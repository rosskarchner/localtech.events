import Link from "next/link";
import type { Group } from "@/lib/types";
import { JoinButton } from "./JoinButton";
import { ManagerOnly } from "./Viewer";
import { TagList } from "./Tags";

export function GroupHeader({ group, tab }: { group: Group; tab: "overview" | "events" | "forum" | "settings" }) {
  const tabs = [
    ["overview", `/groups/${group.slug}`, "Overview"],
    ["events", `/groups/${group.slug}/events`, "Events"],
    ["forum", `/groups/${group.slug}/forum`, "Forum"],
  ] as const;
  return (
    <div className="mb-6 border-b border-stone-200">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{group.name}</h1>
          {group.tagline && <p className="mt-1 text-stone-600">{group.tagline}</p>}
          <TagList tags={group.tags} className="mt-2" />
          <p className="mt-1 text-xs text-stone-500">
            {group.member_count} members · {group.upcoming_count} upcoming events ·{" "}
            <a className="underline" href={`/groups/${group.slug}/calendar.ics`}>iCal feed</a>
            {group.website && <> · <a className="underline" href={group.website} rel="nofollow noopener" target="_blank">website</a></>}
          </p>
        </div>
        <JoinButton groupId={group.id} />
      </div>
      <nav className="-mb-px flex gap-5 text-sm font-semibold">
        {tabs.map(([key, href, label]) => (
          <Link key={key} href={href} className={`border-b-2 pb-2 ${tab === key ? "border-accent text-accent" : "border-transparent text-stone-600 hover:text-stone-900"}`}>{label}</Link>
        ))}
        <ManagerOnly groupId={group.id}>
          <Link href={`/groups/${group.slug}/settings`} className={`border-b-2 pb-2 ${tab === "settings" ? "border-accent text-accent" : "border-transparent text-stone-600 hover:text-stone-900"}`}>Manage</Link>
        </ManagerOnly>
      </nav>
    </div>
  );
}
