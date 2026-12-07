import Link from "next/link";
import { tagDirectory } from "@/lib/queries";
import { FollowTag } from "@/components/FollowTag";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tags" };

export default async function TagsPage() {
  const tags = await tagDirectory();
  return (
    <div className="card p-6">
      <h1 className="text-2xl font-extrabold">Tags</h1>
      <p className="mb-5 text-sm text-stone-600">
        Follow tags to fill your front page with matching events and discussions, along with the groups you belong to.
      </p>
      <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        {tags.map((t) => (
          <li key={t.tag} className="flex items-baseline justify-between gap-2 border-b border-stone-100 pb-2">
            <div>
              <Link href={`/tags/${t.tag}`} className="font-mono font-semibold text-orange-800 hover:underline">#{t.tag}</Link>
              <div className="text-xs text-stone-500">
                {t.groups} groups · {t.upcoming_events} upcoming events · {t.topics} topics · {t.followers} followers
              </div>
            </div>
            <FollowTag tag={t.tag} compact />
          </li>
        ))}
      </ul>
    </div>
  );
}
