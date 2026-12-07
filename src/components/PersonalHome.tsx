"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { backend } from "@/lib/backend";
import type { EventRow, Topic } from "@/lib/types";
import { EventList } from "./EventList";
import { TopicList } from "./TopicList";
import { FollowTag } from "./FollowTag";
import { useViewer } from "./Viewer";

const DAY = 86400000;

// Signed in: the front page is only what matches the viewer's groups and followed tags.
// Signed out (or ?view=all): everything, as rendered on the server.
export function HomeSwitch({ everything, forceAll }: { everything: React.ReactNode; forceAll: boolean }) {
  const v = useViewer();
  if (v.loading || !v.userId) return <>{everything}</>;
  if (forceAll) {
    return (
      <>
        <p className="mb-4 rounded bg-stone-100 px-3 py-2 text-sm text-stone-700">
          You&apos;re seeing everything on the site. <Link href="/" className="font-semibold text-accent underline">Back to your front page</Link>
        </p>
        {everything}
      </>
    );
  }
  return <PersonalHome />;
}

type Feed = { events: EventRow[]; hot: Topic[]; fresh: Topic[]; active: Topic[] };

function PersonalHome() {
  const v = useViewer();
  const groups = [...v.memberOf];
  const tags = [...v.followedTags].sort();
  const key = `${groups.join(",")}|${tags.join(",")}`;
  const [feed, setFeed] = useState<{ key: string; data: Feed } | null>(null);
  const [suggested, setSuggested] = useState<string[]>([]);

  useEffect(() => {
    const b = backend();
    const [gs, ts] = key.split("|").map((s) => (s ? s.split(",") : []));
    if (!gs.length && !ts.length) {
      b.from("tag_counts").select("tag,groups,upcoming_events,topics").then(({ data }) => {
        const rows = (data ?? []) as { tag: string; groups: number; upcoming_events: number; topics: number }[];
        setSuggested(rows.sort((x, y) => y.groups + y.upcoming_events + y.topics - (x.groups + x.upcoming_events + x.topics)).slice(0, 18).map((r) => r.tag));
      });
      return;
    }
    const or = [gs.length ? `group_id.in.(${gs.join(",")})` : null, ts.length ? `tags.ov.{${ts.join(",")}}` : null].filter(Boolean).join(",");
    const now = new Date();
    Promise.all([
      b.from("event_feed").select("*").or(or).eq("canceled", false).gte("ends_at", now.toISOString())
        .lte("starts_at", new Date(+now + 21 * DAY).toISOString()).order("starts_at").limit(40),
      b.from("topic_feed").select("*").or(or).order("hot", { ascending: false }).limit(12),
      b.from("topic_feed").select("*").or(or).order("created_at", { ascending: false }).limit(8),
      b.from("topic_feed").select("*").or(or).gt("comment_count", 0).order("last_activity_at", { ascending: false }).limit(8),
    ]).then(([e, h, n, a]) => {
      setFeed({ key, data: { events: (e.data ?? []) as EventRow[], hot: (h.data ?? []) as Topic[], fresh: (n.data ?? []) as Topic[], active: (a.data ?? []) as Topic[] } });
    });
  }, [key]);

  const header = (
    <section className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Your front page</h1>
        <p className="mt-1 text-sm text-stone-600">
          From {groups.length} group{groups.length === 1 ? "" : "s"} you belong to and {tags.length} tag{tags.length === 1 ? "" : "s"} you follow
          {tags.length > 0 && <>: {tags.map((t, i) => <span key={t}>{i ? ", " : ""}<Link className="font-mono text-orange-800 hover:underline" href={`/tags/${t}`}>#{t}</Link></span>)}</>}.{" "}
          <Link href="/tags" className="underline">Manage tags</Link> · <Link href="/?view=all" className="underline">Show everything</Link>
        </p>
      </div>
      <div className="flex gap-2">
        <Link href="/groups" className="btn btn-ghost">Find groups</Link>
        <Link href="/submit" className="btn btn-accent">Start a discussion</Link>
      </div>
    </section>
  );

  if (!groups.length && !tags.length) {
    return (
      <div className="space-y-6">
        {header}
        <section className="card max-w-3xl space-y-4 p-6">
          <h2 className="text-xl font-bold">Make this page yours</h2>
          <p className="text-stone-700">
            Once you&apos;re signed in, your front page shows only events and discussions from groups you join and tags you follow.
            Pick a few tags to start, or <Link href="/groups" className="text-accent underline">browse groups</Link>.
          </p>
          <ul className="flex flex-wrap gap-2">
            {suggested.map((t) => (
              <li key={t} className="flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1">
                <span className="font-mono text-sm text-orange-900">#{t}</span>
                <FollowTag tag={t} compact />
              </li>
            ))}
          </ul>
          <p className="text-sm"><Link href="/?view=all" className="text-accent underline">Or see everything happening on the site →</Link></p>
        </section>
      </div>
    );
  }

  const data = feed?.key === key ? feed.data : null;
  return (
    <div className="space-y-8">
      {header}
      {!data ? <p className="text-stone-500">Loading your feed…</p> : (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <section className="card p-5">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-lg font-bold">Your upcoming events</h2>
              <Link href="/events" className="text-sm text-accent hover:underline">All events →</Link>
            </div>
            <EventList events={data.events} empty="Nothing in the next three weeks matches your groups or tags." />
          </section>
          <div className="space-y-6">
            <section className="card p-5">
              <h2 className="mb-4 text-lg font-bold">Top discussions for you</h2>
              <TopicList topics={data.hot} numbered empty="No discussions match yet." />
            </section>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <section className="card p-5">
                <h2 className="mb-3 font-bold">New</h2>
                <TopicList topics={data.fresh} />
              </section>
              <section className="card p-5">
                <h2 className="mb-3 font-bold">Active</h2>
                <TopicList topics={data.active} empty="No active threads." />
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
