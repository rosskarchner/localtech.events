import Link from "next/link";
import { topics } from "@/lib/queries";
import { TopicList } from "@/components/TopicList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Discuss" };

export default async function Discuss({ searchParams }: PageProps<"/discuss">) {
  const { sort: s, where } = await searchParams;
  const sort = s === "new" || s === "active" ? s : "hot";
  const townSquare = where === "town-square";
  const list = await topics({ sort, limit: 60, ...(townSquare ? { groupId: null } : {}) });
  const q = (k: string) => `?sort=${k}${townSquare ? "&where=town-square" : ""}`;
  return (
    <div className="card p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{townSquare ? "Town Square" : "All discussions"}</h1>
          <p className="text-sm text-stone-600">
            {townSquare ? "Site-wide topics that don't belong to one group." : "Every group's forum plus the Town Square."}{" "}
            <Link className="text-accent underline" href={townSquare ? "/discuss" : "/discuss?where=town-square"}>{townSquare ? "Show everything" : "Town Square only"}</Link>
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex gap-3 text-sm">
            {(["hot", "new", "active"] as const).map((k) => (
              <Link key={k} href={q(k)} className={sort === k ? "font-bold text-accent" : "text-stone-600 hover:underline"}>{k}</Link>
            ))}
          </div>
          <Link href="/submit" className="btn btn-accent">New topic</Link>
        </div>
      </div>
      <TopicList topics={list} numbered />
    </div>
  );
}
