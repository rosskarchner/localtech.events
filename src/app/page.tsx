import Link from "next/link";
import { site } from "@/lib/config";
import { topics, upcomingEvents, groups } from "@/lib/queries";
import { EventList } from "@/components/EventList";
import { TopicList } from "@/components/TopicList";
import { HomeSwitch } from "@/components/PersonalHome";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: PageProps<"/">) {
  const { view } = await searchParams;
  const [events, hot, fresh, active, allGroups] = await Promise.all([
    upcomingEvents({ days: 14, limit: 40 }),
    topics({ sort: "hot", limit: 12 }),
    topics({ sort: "new", limit: 8 }),
    topics({ sort: "active", limit: 8 }),
    groups(),
  ]);
  const everything = (
    <div className="space-y-8">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">What&apos;s happening in {site.city} tech</h1>
          <p className="mt-1 text-stone-600">
            {events.length} events in the next two weeks from {allGroups.length} groups, plus what people are talking about.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/groups/new" className="btn btn-ghost">Start a group</Link>
          <Link href="/submit" className="btn btn-accent">Start a discussion</Link>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <section className="card p-5">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-lg font-bold">Upcoming events</h2>
            <Link href="/events" className="text-sm text-accent hover:underline">All events →</Link>
          </div>
          <EventList events={events} />
        </section>

        <div className="space-y-6">
          <section className="card p-5">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-lg font-bold">Top discussions</h2>
              <Link href="/discuss" className="text-sm text-accent hover:underline">More →</Link>
            </div>
            <TopicList topics={hot} numbered />
          </section>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <section className="card p-5">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="font-bold">New</h2>
                <Link href="/discuss?sort=new" className="text-sm text-accent hover:underline">More →</Link>
              </div>
              <TopicList topics={fresh} showGroup={false} />
            </section>
            <section className="card p-5">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="font-bold">Active</h2>
                <Link href="/discuss?sort=active" className="text-sm text-accent hover:underline">More →</Link>
              </div>
              <TopicList topics={active} showGroup={false} />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
  return <HomeSwitch everything={everything} forceAll={view === "all"} />;
}
