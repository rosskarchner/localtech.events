import Link from "next/link";
import { loadGroup } from "@/lib/group";
import { topics } from "@/lib/queries";
import { GroupHeader } from "@/components/GroupHeader";
import { TopicList } from "@/components/TopicList";

export const dynamic = "force-dynamic";

export default async function GroupForum({ params, searchParams }: PageProps<"/groups/[slug]/forum">) {
  const g = await loadGroup(params);
  const { sort: s } = await searchParams;
  const sort = s === "new" || s === "active" ? s : "hot";
  const list = await topics({ sort, groupId: g.id, limit: 50 });
  return (
    <div>
      <GroupHeader group={g} tab="forum" />
      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex gap-3 text-sm">
            {(["hot", "new", "active"] as const).map((k) => (
              <Link key={k} href={`?sort=${k}`} className={sort === k ? "font-bold text-accent" : "text-stone-600 hover:underline"}>{k}</Link>
            ))}
          </div>
          <Link href={`/submit?group=${g.slug}`} className="btn btn-accent">New topic</Link>
        </div>
        <TopicList topics={list} showGroup={false} numbered empty="No discussions yet." />
      </div>
    </div>
  );
}
