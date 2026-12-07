"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { backend } from "@/lib/backend";
import { CommentForm } from "./CommentForm";
import { useViewer } from "./Viewer";

// Reply / delete links under a comment. Delete is allowed for the author and the group's managers (RLS).
export function CommentActions({ topicId, commentId, authorId, groupId }: { topicId: number; commentId: number; authorId: string; groupId: number | null }) {
  const v = useViewer();
  const router = useRouter();
  const [replying, setReplying] = useState(false);
  const canDelete = !!v.userId && (v.userId === authorId || (groupId !== null && v.managerOf.has(groupId)));
  return (
    <div>
      <div className="flex gap-3 text-xs text-stone-500">
        <button className="hover:underline" onClick={() => setReplying(!replying)}>{replying ? "cancel" : "reply"}</button>
        {canDelete && (
          <button className="hover:underline" onClick={async () => {
            if (!confirm("Delete this comment and its replies?")) return;
            await backend().from("comments").delete().eq("id", commentId);
            router.refresh();
          }}>delete</button>
        )}
      </div>
      {replying && <div className="mt-2"><CommentForm topicId={topicId} parentId={commentId} autoFocus onDone={() => setReplying(false)} /></div>}
    </div>
  );
}

export function TopicActions({ topicId, authorId, groupId, groupSlug }: { topicId: number; authorId: string; groupId: number | null; groupSlug: string | null }) {
  const v = useViewer();
  const router = useRouter();
  const canDelete = !!v.userId && (v.userId === authorId || (groupId !== null && v.managerOf.has(groupId)));
  if (!canDelete) return null;
  return (
    <button className="text-xs text-stone-500 hover:underline" onClick={async () => {
      if (!confirm("Delete this topic and all its comments?")) return;
      await backend().from("topics").delete().eq("id", topicId);
      router.push(groupSlug ? `/groups/${groupSlug}/forum` : "/discuss");
    }}>delete topic</button>
  );
}
