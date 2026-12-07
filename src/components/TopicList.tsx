import Link from "next/link";
import { domainOf, timeAgo } from "@/lib/format";
import type { Topic } from "@/lib/types";
import { VoteButton } from "./VoteButton";
import { TagList } from "./Tags";

export function TopicList({ topics, showGroup = true, numbered = false, empty = "Nothing here yet." }: {
  topics: Topic[]; showGroup?: boolean; numbered?: boolean; empty?: string;
}) {
  if (!topics.length) return <p className="text-sm text-stone-500">{empty}</p>;
  return (
    <ol className="space-y-3">
      {topics.map((t, i) => (
        <li key={t.id} className="flex gap-2">
          {numbered && <span className="w-6 shrink-0 pt-0.5 text-right font-mono text-xs text-stone-400">{i + 1}.</span>}
          <VoteButton kind="topic" id={t.id} score={t.score} authorId={t.author_id} />
          <div className="min-w-0">
            <div className="leading-snug">
              <Link href={t.url ?? `/t/${t.id}`} className="font-semibold hover:text-accent" {...(t.url ? { rel: "nofollow noopener", target: "_blank" } : {})}>
                {t.title}
              </Link>
              {t.url && <span className="ml-1 text-xs text-stone-500">({domainOf(t.url)})</span>}
              <TagList tags={t.tags} className="ml-1.5" />
            </div>
            <div className="text-xs text-stone-500">
              {t.score} point{t.score === 1 ? "" : "s"} by{" "}
              <Link href={`/u/${t.author_username}`} className="hover:underline">{t.author_username}</Link>{" "}
              {timeAgo(t.created_at)}
              {showGroup && (
                <> in {t.group_slug ? <Link href={`/groups/${t.group_slug}/forum`} className="hover:underline">{t.group_name}</Link> : <Link href="/discuss" className="hover:underline">Town Square</Link>}</>
              )}{" "}
              · <Link href={`/t/${t.id}`} className="hover:underline">{t.comment_count} comment{t.comment_count === 1 ? "" : "s"}</Link>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
