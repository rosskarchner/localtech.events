import Link from "next/link";
import { notFound } from "next/navigation";
import { commentsFor, profilesById, topic as getTopic } from "@/lib/queries";
import { domainOf, timeAgo } from "@/lib/format";
import { renderMarkdown } from "@/lib/markdown";
import type { Comment, Profile } from "@/lib/types";
import { VoteButton } from "@/components/VoteButton";
import { TagList } from "@/components/Tags";
import { CommentForm } from "@/components/CommentForm";
import { CommentActions, TopicActions } from "@/components/CommentActions";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/t/[id]">) {
  const { id } = await params;
  const t = await getTopic(Number(id));
  return { title: t?.title ?? "Discussion" };
}

function Thread({ comments, parent, people, topicId, groupId, depth }: {
  comments: Comment[]; parent: number | null; people: Map<string, Profile>; topicId: number; groupId: number | null; depth: number;
}) {
  const kids = comments.filter((c) => c.parent_id === parent).sort((a, b) => b.score - a.score || +new Date(a.created_at) - +new Date(b.created_at));
  if (!kids.length) return null;
  return (
    <ul className={depth ? "ml-4 border-l border-stone-200 pl-4" : ""}>
      {kids.map((c) => {
        const p = people.get(c.author_id);
        return (
          <li key={c.id} id={`c${c.id}`} className="mt-4">
            <div className="flex gap-2">
              <VoteButton kind="comment" id={c.id} score={c.score} authorId={c.author_id} />
              <div className="min-w-0 flex-1">
                <div className="text-xs text-stone-500">
                  <Link href={`/u/${p?.username}`} className="font-semibold text-stone-700 hover:underline">{p?.username ?? "deleted"}</Link>{" "}
                  <a href={`#c${c.id}`} className="hover:underline">{timeAgo(c.created_at)}</a> · {c.score} point{c.score === 1 ? "" : "s"}
                </div>
                <div className="prose-lite text-sm" dangerouslySetInnerHTML={{ __html: renderMarkdown(c.body) }} />
                <CommentActions topicId={topicId} commentId={c.id} authorId={c.author_id} groupId={groupId} />
              </div>
            </div>
            <Thread comments={comments} parent={c.id} people={people} topicId={topicId} groupId={groupId} depth={depth + 1} />
          </li>
        );
      })}
    </ul>
  );
}

export default async function TopicPage({ params }: PageProps<"/t/[id]">) {
  const { id } = await params;
  const t = await getTopic(Number(id));
  if (!t) notFound();
  const comments = await commentsFor(t.id);
  const people = await profilesById(comments.map((c) => c.author_id));
  return (
    <div className="card mx-auto max-w-4xl p-6">
      <div className="flex gap-2">
        <VoteButton kind="topic" id={t.id} score={t.score} authorId={t.author_id} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold leading-tight">
            {t.url ? <a href={t.url} className="hover:text-accent" rel="nofollow noopener" target="_blank">{t.title}</a> : t.title}
            {t.url && <span className="ml-2 text-sm font-normal text-stone-500">({domainOf(t.url)})</span>}
          </h1>
          <TagList tags={t.tags} className="mt-1" />
          <div className="mt-1 text-xs text-stone-500">
            {t.score} points by <Link href={`/u/${t.author_username}`} className="hover:underline">{t.author_username}</Link> {timeAgo(t.created_at)} in{" "}
            {t.group_slug ? <Link href={`/groups/${t.group_slug}/forum`} className="hover:underline">{t.group_name}</Link> : <Link href="/discuss?where=town-square" className="hover:underline">Town Square</Link>}
            {" "}· <TopicActions topicId={t.id} authorId={t.author_id} groupId={t.group_id} groupSlug={t.group_slug} />
          </div>
        </div>
      </div>
      {t.body && <div className="prose-lite mt-4" dangerouslySetInnerHTML={{ __html: renderMarkdown(t.body) }} />}
      <div className="mt-6 border-t border-stone-200 pt-4">
        <CommentForm topicId={t.id} />
      </div>
      <h2 className="mt-6 text-sm font-bold text-stone-500">{t.comment_count} comment{t.comment_count === 1 ? "" : "s"}</h2>
      <Thread comments={comments} parent={null} people={people} topicId={t.id} groupId={t.group_id} depth={0} />
    </div>
  );
}
