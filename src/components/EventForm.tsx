"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { backend, friendlyError } from "@/lib/backend";
import { HORIZON_DAYS, RULE_PRESETS, occurrences, zonedToUtc } from "@/lib/recurrence";
import type { EventRow } from "@/lib/types";
import { useViewer } from "./Viewer";
import { TagField } from "./Tags";
import { parseTags } from "@/lib/tags";

const WD = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function localParts(iso: string, tz: string) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(iso));
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
}

export function EventForm({ groupId, groupSlug, timezone, existing }: { groupId: number; groupSlug: string; timezone: string; existing?: EventRow }) {
  const v = useViewer();
  const router = useRouter();
  const [repeat, setRepeat] = useState(-1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (v.loading) return <p className="text-stone-500">Checking sign-in…</p>;
  if (!v.managerOf.has(groupId)) return <p className="text-stone-600">Only this group&apos;s organizers can schedule events.</p>;
  const start = existing ? localParts(existing.starts_at, timezone) : null;
  const durationMin = existing ? Math.round((+new Date(existing.ends_at) - +new Date(existing.starts_at)) / 60000) : 120;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    const f = new FormData(e.currentTarget);
    const [y, mo, d] = String(f.get("date")).split("-").map(Number);
    const [h, mi] = String(f.get("time")).split(":").map(Number);
    const startsAt = zonedToUtc(y, mo, d, h, mi, timezone);
    const duration = Number(f.get("duration"));
    const fields = {
      title: String(f.get("title")).trim(),
      description: String(f.get("description") ?? "").trim() || null,
      venue_name: String(f.get("venue_name") ?? "").trim() || null,
      address: String(f.get("address") ?? "").trim() || null,
      online_url: String(f.get("online_url") ?? "").trim() || null,
      tags: parseTags(String(f.get("tags") ?? "")),
    };
    const b = backend();
    if (existing) {
      const r = await b.from("events").update({ ...fields, starts_at: startsAt.toISOString(), ends_at: new Date(+startsAt + duration * 60000).toISOString() }).eq("id", existing.id).select();
      if (r.error || !r.data?.length) { setError(friendlyError(r.error) || "Not saved."); setBusy(false); return; }
      router.push(`/events/${existing.id}`);
      router.refresh();
      return;
    }
    if (repeat < 0) {
      const r = await b.from("events").insert({ ...fields, group_id: groupId, starts_at: startsAt.toISOString(), ends_at: new Date(+startsAt + duration * 60000).toISOString() }).select("id").single();
      if (r.error) { setError(friendlyError(r.error)); setBusy(false); return; }
      router.push(`/events/${(r.data as { id: number }).id}`);
      return;
    }
    // Recurring: store the rule, then materialize the next HORIZON_DAYS of dates as events
    // (the daily job keeps extending them), so each date can take its own RSVPs.
    const wdIndex = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
    const nth = Math.ceil(d / 7);
    const rrule = RULE_PRESETS[repeat].rule(WD[wdIndex], nth);
    const until = String(f.get("until") ?? "") ? zonedToUtc(...(String(f.get("until")).split("-").map(Number) as [number, number, number]), 23, 59, timezone).toISOString() : null;
    const series = { ...fields, group_id: groupId, rrule, first_starts_at: startsAt.toISOString(), duration_minutes: duration, timezone, until };
    const s = await b.from("event_series").insert(series).select("id").single();
    if (s.error) { setError(friendlyError(s.error)); setBusy(false); return; }
    const seriesId = (s.data as { id: number }).id;
    const occ = occurrences(series, new Date(+startsAt - 60000), new Date(Date.now() + HORIZON_DAYS * 86400000));
    const rows = occ.map((o) => ({ ...fields, group_id: groupId, series_id: seriesId, starts_at: o.starts_at.toISOString(), ends_at: o.ends_at.toISOString() }));
    if (rows.length) {
      const r = await b.from("events").insert(rows);
      if (r.error) { setError(friendlyError(r.error)); setBusy(false); return; }
    }
    router.push(`/groups/${groupSlug}/events`);
  }

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-xl font-bold">{existing ? "Edit event" : "New event"}</h1>
      <div>
        <label className="label" htmlFor="title">Title</label>
        <input className="field" id="title" name="title" required minLength={3} maxLength={140} defaultValue={existing?.title} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="date">Date</label>
          <input className="field" id="date" name="date" type="date" required defaultValue={start?.date} />
        </div>
        <div>
          <label className="label" htmlFor="time">Start time</label>
          <input className="field" id="time" name="time" type="time" required defaultValue={start?.time ?? "18:30"} />
        </div>
        <div>
          <label className="label" htmlFor="duration">Length</label>
          <select className="field" id="duration" name="duration" defaultValue={String(durationMin)}>
            {[60, 90, 120, 150, 180, 240, 360, 480].map((m) => <option key={m} value={m}>{m / 60} hours</option>)}
          </select>
        </div>
      </div>
      <p className="-mt-2 text-xs text-stone-500">Times are in {timezone.replace("_", " ")}.</p>
      {!existing && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="repeat">Repeats</label>
            <select className="field" id="repeat" value={repeat} onChange={(e) => setRepeat(Number(e.target.value))}>
              <option value={-1}>Does not repeat</option>
              {RULE_PRESETS.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
            </select>
          </div>
          {repeat >= 0 && (
            <div>
              <label className="label" htmlFor="until">Ends on <span className="font-normal text-stone-500">(optional)</span></label>
              <input className="field" id="until" name="until" type="date" />
            </div>
          )}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="venue_name">Venue</label>
          <input className="field" id="venue_name" name="venue_name" maxLength={140} defaultValue={existing?.venue_name ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="address">Address</label>
          <input className="field" id="address" name="address" maxLength={240} defaultValue={existing?.address ?? ""} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="online_url">Online link <span className="font-normal text-stone-500">(optional)</span></label>
        <input className="field" id="online_url" name="online_url" type="url" placeholder="https://" defaultValue={existing?.online_url ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor="description">Details <span className="font-normal text-stone-500">(Markdown)</span></label>
        <textarea className="field" id="description" name="description" rows={8} maxLength={10000} defaultValue={existing?.description ?? ""} />
      </div>
      <TagField defaultValue={existing?.tags} hint="The group's own tags are added automatically." />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="btn btn-accent" disabled={busy}>{busy ? "Saving…" : existing ? "Save changes" : "Create event"}</button>
    </form>
  );
}
