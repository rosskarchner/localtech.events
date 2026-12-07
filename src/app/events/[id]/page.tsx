import Link from "next/link";
import { notFound } from "next/navigation";
import { event, profilesById, rsvpsFor, series as getSeries } from "@/lib/queries";
import { fmtDate, fmtTime } from "@/lib/format";
import { renderMarkdown } from "@/lib/markdown";
import { describeRule } from "@/lib/recurrence";
import { Rsvp } from "@/components/Rsvp";
import { EventAdmin } from "@/components/EventAdmin";
import { TagList } from "@/components/Tags";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/events/[id]">) {
  const { id } = await params;
  const e = await event(Number(id));
  return { title: e?.title ?? "Event" };
}

export default async function EventPage({ params }: PageProps<"/events/[id]">) {
  const { id } = await params;
  const e = await event(Number(id));
  if (!e) notFound();
  const [rsvps, s] = await Promise.all([rsvpsFor(e.id), e.series_id ? getSeries(e.series_id) : null]);
  const people = await profilesById(rsvps.map((r) => r.user_id));
  const going = rsvps.filter((r) => r.status === "going");
  const maybe = rsvps.filter((r) => r.status === "maybe");
  const past = new Date(e.ends_at) < new Date();
  const mapUrl = e.address ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(e.address)}` : null;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <article className="card space-y-4 p-6">
        <div>
          <Link href={`/groups/${e.group_slug}`} className="text-sm font-semibold text-accent hover:underline">{e.group_name}</Link>
          <h1 className={`text-3xl font-extrabold tracking-tight ${e.canceled ? "line-through decoration-red-600" : ""}`}>{e.title}</h1>
          <TagList tags={e.tags} className="mt-2" />
          {e.canceled && <p className="mt-1 font-bold text-red-700">This event has been canceled.</p>}
          {past && !e.canceled && <p className="mt-1 text-sm font-semibold text-stone-500">This event has ended.</p>}
        </div>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="font-semibold text-stone-500">When</dt>
          <dd>{fmtDate(e.starts_at, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}, {fmtTime(e.starts_at)} – {fmtTime(e.ends_at)}
            {s && <span className="block text-xs text-stone-500">↻ {describeRule(s.rrule)}</span>}</dd>
          {(e.venue_name || e.address) && (<>
            <dt className="font-semibold text-stone-500">Where</dt>
            <dd>{e.venue_name}{e.address && <> · {mapUrl ? <a href={mapUrl} className="underline" target="_blank" rel="noopener">{e.address}</a> : e.address}</>}</dd>
          </>)}
          {e.online_url && (<>
            <dt className="font-semibold text-stone-500">Online</dt>
            <dd><a href={e.online_url} className="text-accent underline" rel="nofollow noopener" target="_blank">{e.online_url}</a></dd>
          </>)}
        </dl>
        <Rsvp eventId={e.id} past={past || e.canceled} />
        <EventAdmin id={e.id} groupId={e.group_id} groupSlug={e.group_slug} canceled={e.canceled} seriesId={e.series_id} />
        {e.description && <div className="prose-lite border-t border-stone-200 pt-4" dangerouslySetInnerHTML={{ __html: renderMarkdown(e.description) }} />}
      </article>
      <aside className="card h-fit space-y-4 p-5">
        <div>
          <h2 className="font-bold">{going.length} going</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
            {going.map((r) => { const p = people.get(r.user_id); return p ? <li key={r.user_id}><Link className="rounded-full bg-stone-100 px-2 py-0.5 hover:bg-stone-200" href={`/u/${p.username}`}>{p.username}</Link></li> : null; })}
          </ul>
        </div>
        {maybe.length > 0 && (
          <div>
            <h2 className="font-bold">{maybe.length} maybe</h2>
            <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
              {maybe.map((r) => { const p = people.get(r.user_id); return p ? <li key={r.user_id}><Link className="rounded-full bg-stone-100 px-2 py-0.5 hover:bg-stone-200" href={`/u/${p.username}`}>{p.username}</Link></li> : null; })}
            </ul>
          </div>
        )}
        <a href={`/events/${e.id}/event.ics`} className="btn btn-ghost w-full justify-center">Add to calendar</a>
      </aside>
    </div>
  );
}
