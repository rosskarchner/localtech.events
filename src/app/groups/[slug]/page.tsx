import Link from "next/link";
import { loadGroup } from "@/lib/group";
import { memberIds, profilesById, rolesFor, topics, upcomingEvents } from "@/lib/queries";
import { renderMarkdown } from "@/lib/markdown";
import { GroupHeader } from "@/components/GroupHeader";
import { EventList } from "@/components/EventList";
import { TopicList } from "@/components/TopicList";
import { ManagerOnly } from "@/components/Viewer";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/groups/[slug]">) {
  const g = await loadGroup(params);
  return { title: g.name, description: g.tagline ?? undefined };
}

export default async function GroupPage({ params }: PageProps<"/groups/[slug]">) {
  const g = await loadGroup(params);
  const [events, recent, roles, members] = await Promise.all([
    upcomingEvents({ groupId: g.id, limit: 6 }),
    topics({ sort: "new", groupId: g.id, limit: 6 }),
    rolesFor(g.id),
    memberIds(g.id, 30),
  ]);
  const people = await profilesById([...roles.map((r) => r.user_id), ...members]);
  return (
    <div>
      <GroupHeader group={g} tab="overview" />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {g.description && <section className="card prose-lite p-5" dangerouslySetInnerHTML={{ __html: renderMarkdown(g.description) }} />}
          <section className="card p-5">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-lg font-bold">Upcoming events</h2>
              <ManagerOnly groupId={g.id}><Link href={`/events/new?group=${g.slug}`} className="text-sm text-accent hover:underline">+ New event</Link></ManagerOnly>
            </div>
            <EventList events={events} showGroup={false} empty="No events scheduled yet." />
          </section>
          <section className="card p-5">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-lg font-bold">Recent discussions</h2>
              <Link href={`/submit?group=${g.slug}`} className="text-sm text-accent hover:underline">+ New topic</Link>
            </div>
            <TopicList topics={recent} showGroup={false} empty="No discussions yet. Start one!" />
          </section>
        </div>
        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-2 font-bold">Organizers</h2>
            <ul className="space-y-1 text-sm">
              {roles.map((r) => {
                const p = people.get(r.user_id);
                return (
                  <li key={r.user_id}>
                    <Link href={`/u/${p?.username}`} className="font-medium hover:underline">{p?.display_name ?? "Unknown"}</Link>{" "}
                    <span className="text-xs text-stone-500">{r.role === "creator" ? "founder" : "manager"}</span>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className="card p-5">
            <h2 className="mb-2 font-bold">Members <span className="font-normal text-stone-500">({g.member_count})</span></h2>
            <ul className="flex flex-wrap gap-1.5 text-xs">
              {members.map((id) => {
                const p = people.get(id);
                return p ? <li key={id}><Link className="rounded-full bg-stone-100 px-2 py-0.5 hover:bg-stone-200" href={`/u/${p.username}`}>{p.username}</Link></li> : null;
              })}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
