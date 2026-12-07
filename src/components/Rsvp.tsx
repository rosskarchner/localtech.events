"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { backend } from "@/lib/backend";
import { useViewer } from "./Viewer";

export function Rsvp({ eventId, past }: { eventId: number; past: boolean }) {
  const v = useViewer();
  const router = useRouter();
  const [status, setStatus] = useState<"going" | "maybe" | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!v.userId) return;
    backend().from("rsvps").select("status").eq("event_id", eventId).eq("user_id", v.userId).maybeSingle()
      .then(({ data }) => setStatus((data as { status: "going" | "maybe" } | null)?.status ?? null));
  }, [v.userId, eventId]);

  if (past) return null;
  async function set(next: "going" | "maybe" | null) {
    if (!v.userId) { router.push("/login"); return; }
    setBusy(true);
    const b = backend();
    if (next === null) await b.from("rsvps").delete().eq("event_id", eventId).eq("user_id", v.userId);
    else await b.from("rsvps").upsert({ event_id: eventId, user_id: v.userId, status: next });
    setStatus(next);
    setBusy(false);
    router.refresh();
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold">Are you going?</span>
      <button disabled={busy} onClick={() => set(status === "going" ? null : "going")} className={status === "going" ? "btn btn-accent" : "btn btn-ghost"}>
        {status === "going" ? "✓ Going" : "Going"}
      </button>
      <button disabled={busy} onClick={() => set(status === "maybe" ? null : "maybe")} className={status === "maybe" ? "btn" : "btn btn-ghost"}>
        {status === "maybe" ? "✓ Maybe" : "Maybe"}
      </button>
    </div>
  );
}
