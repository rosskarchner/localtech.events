import Link from "next/link";
import { loadGroup } from "@/lib/group";
import { pastEvents, seriesForGroup, upcomingEvents } from "@/lib/queries";
import { describeRule } from "@/lib/recurrence";
import { GroupHeader } from "@/components/GroupHeader";
import { EventList } from "@/components/EventList";
import { ManagerOnly } from "@/components/Viewer";

export const dynamic = "force-dynamic";

export default async function GroupEvents({ params }: PageProps<"/groups/[slug]/events">) {
  const g = await loadGroup(params);
  const [upcoming, past, series] = await Promise.all([upcomingEvents({ groupId: g.id }), pastEvents(g.id, 10), seriesForGroup(g.id)]);
  return (
    <div>
      <GroupHeader group={g} tab="events" />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="card p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-bold">Upcoming</h2>
            <ManagerOnly groupId={g.id}><Link href={`/events/new?group=${g.slug}`} className="btn btn-accent">New event</Link></ManagerOnly>
          </div>
          <EventList events={upcoming} showGroup={false} empty="Nothing scheduled." />
          {past.length > 0 && (
            <>
              <h2 className="mb-3 mt-8 text-lg font-bold text-stone-500">Past</h2>
              <EventList events={past} showGroup={false} />
            </>
          )}
        </section>
        <aside className="card h-fit p-5">
          <h2 className="mb-2 font-bold">Recurring series</h2>
          {series.length === 0 ? <p className="text-sm text-stone-500">None.</p> : (
            <ul className="space-y-2 text-sm">
              {series.map((s) => (
                <li key={s.id}><span className="font-medium">{s.title}</span><br /><span className="text-xs text-stone-500">{describeRule(s.rrule)}</span></li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
