import Link from "next/link";
import { groups } from "@/lib/queries";
import { fmtDateTime } from "@/lib/format";
import { TagList } from "@/components/Tags";

export const dynamic = "force-dynamic";
export const metadata = { title: "Groups" };

export default async function GroupsPage() {
  const all = await groups();
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-extrabold">Groups</h1>
          <p className="text-stone-600">{all.length} local tech groups. Join one, or start your own.</p>
        </div>
        <Link href="/groups/new" className="btn btn-accent">Start a group</Link>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {all.map((g) => (
          <li key={g.id} className="card flex flex-col p-5">
            <Link href={`/groups/${g.slug}`} className="text-lg font-bold leading-tight hover:text-accent">{g.name}</Link>
            {g.tagline && <p className="mt-1 text-sm text-stone-600">{g.tagline}</p>}
            <TagList tags={g.tags} className="mt-2" />
            <div className="mt-auto pt-3 text-xs text-stone-500">
              {g.member_count} members · {g.upcoming_count} upcoming
              {g.next_event_at && <> · next {fmtDateTime(g.next_event_at)}</>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
