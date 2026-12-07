import { upcomingEvents } from "@/lib/queries";
import { site } from "@/lib/config";
import { EventList } from "@/components/EventList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Events" };

export default async function EventsPage() {
  const events = await upcomingEvents({ days: 60 });
  return (
    <div className="card p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold">Upcoming events</h1>
          <p className="text-sm text-stone-600">Everything on the {site.city} tech calendar for the next 60 days.</p>
        </div>
        <a href="/calendar.ics" className="btn btn-ghost">Subscribe (iCal)</a>
      </div>
      <EventList events={events} />
    </div>
  );
}
