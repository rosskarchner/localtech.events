import Link from "next/link";
import { dayKey, fmtDay, fmtTime } from "@/lib/format";
import type { EventRow } from "@/lib/types";
import { TagList } from "./Tags";

export function EventList({ events, showGroup = true, empty = "No upcoming events." }: { events: EventRow[]; showGroup?: boolean; empty?: string }) {
  if (!events.length) return <p className="text-sm text-stone-500">{empty}</p>;
  const days: [string, EventRow[]][] = [];
  for (const e of events) {
    const k = dayKey(e.starts_at);
    const last = days[days.length - 1];
    if (last && last[0] === k) last[1].push(e);
    else days.push([k, [e]]);
  }
  return (
    <div className="space-y-5">
      {days.map(([k, evs]) => (
        <section key={k}>
          <h3 className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-stone-500">{fmtDay(evs[0].starts_at)}</h3>
          <ul className="space-y-2">
            {evs.map((e) => (
              <li key={e.id} className="flex gap-3">
                <span className="w-16 shrink-0 pt-0.5 font-mono text-xs text-stone-500">{fmtTime(e.starts_at)}</span>
                <div className="min-w-0">
                  <Link href={`/events/${e.id}`} className="font-semibold leading-snug hover:text-accent">{e.title}</Link>
                  <div className="text-xs text-stone-500">
                    {showGroup && (<><Link href={`/groups/${e.group_slug}`} className="hover:underline">{e.group_name}</Link> · </>)}
                    {e.venue_name ?? (e.online_url ? "Online" : "TBA")}
                    {e.going_count > 0 && <> · {e.going_count} going</>}
                    {e.series_id && <> · <span title="Recurring event">↻</span></>}
                  </div>
                  <TagList tags={e.tags} className="mt-0.5" />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
