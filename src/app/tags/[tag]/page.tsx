import Link from "next/link";
import { notFound } from "next/navigation";
import { taggedEvents, taggedGroups, taggedTopics } from "@/lib/queries";
import { TAG_RE } from "@/lib/tags";
import { EventList } from "@/components/EventList";
import { TopicList } from "@/components/TopicList";
import { FollowTag } from "@/components/FollowTag";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/tags/[tag]">) {
  const { tag } = await params;
  return { title: `#${tag}` };
}

export default async function TagPage({ params }: PageProps<"/tags/[tag]">) {
  const { tag } = await params;
  if (!TAG_RE.test(tag)) notFound();
  const [groups, events, topics] = await Promise.all([taggedGroups(tag), taggedEvents(tag), taggedTopics(tag)]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-mono text-3xl font-extrabold text-orange-800">#{tag}</h1>
          <p className="text-sm text-stone-600">{groups.length} groups · {events.length} upcoming events · {topics.length} discussions · <Link href="/tags" className="underline">all tags</Link></p>
        </div>
        <FollowTag tag={tag} />
      </div>
      {groups.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-2 text-lg font-bold">Groups</h2>
          <ul className="flex flex-wrap gap-2">
            {groups.map((g) => <li key={g.id}><Link href={`/groups/${g.slug}`} className="btn btn-ghost">{g.name}</Link></li>)}
          </ul>
        </section>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">Upcoming events</h2>
          <EventList events={events} empty="No upcoming events with this tag." />
        </section>
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-bold">Discussions</h2>
          <TopicList topics={topics} empty="No discussions with this tag yet." />
        </section>
      </div>
    </div>
  );
}
