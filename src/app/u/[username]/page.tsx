import Link from "next/link";
import { notFound } from "next/navigation";
import { db, must } from "@/lib/server";
import { groupsById, profileByUsername, topics } from "@/lib/queries";
import { renderMarkdown } from "@/lib/markdown";
import { fmtDate } from "@/lib/format";
import { TopicList } from "@/components/TopicList";
import { OwnProfileLink } from "@/components/OwnProfileLink";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/u/[username]">) {
  const { username } = await params;
  return { title: `@${username}` };
}

export default async function UserPage({ params }: PageProps<"/u/[username]">) {
  const { username } = await params;
  const p = await profileByUsername(username);
  if (!p) notFound();
  const [memberships, roles, posts] = await Promise.all([
    must(await db().from("group_members").select("group_id").eq("user_id", p.id), "memberships") as { group_id: number }[],
    must(await db().from("group_roles").select("group_id,role").eq("user_id", p.id), "roles") as { group_id: number; role: string }[],
    topics({ sort: "new", authorId: p.id, limit: 20 }),
  ]);
  const gs = await groupsById(memberships.map((m) => m.group_id));
  const roleOf = new Map(roles.map((r) => [r.group_id, r.role]));
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <aside className="card h-fit space-y-3 p-5">
        <h1 className="text-2xl font-extrabold">{p.display_name}</h1>
        <p className="font-mono text-sm text-stone-500">@{p.username} · joined {fmtDate(p.created_at, { month: "long", year: "numeric" })}</p>
        {p.bio && <div className="prose-lite text-sm" dangerouslySetInnerHTML={{ __html: renderMarkdown(p.bio) }} />}
        <OwnProfileLink userId={p.id} />
        <div>
          <h2 className="mb-1 text-sm font-bold">Groups</h2>
          <ul className="space-y-1 text-sm">
            {gs.map((g) => (
              <li key={g.id}><Link href={`/groups/${g.slug}`} className="hover:underline">{g.name}</Link>
                {roleOf.get(g.id) && <span className="ml-1 text-xs text-stone-500">({roleOf.get(g.id) === "creator" ? "founder" : "manager"})</span>}</li>
            ))}
            {gs.length === 0 && <li className="text-stone-500">None yet.</li>}
          </ul>
        </div>
      </aside>
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-bold">Posts</h2>
        <TopicList topics={posts} empty="No posts yet." />
      </section>
    </div>
  );
}
