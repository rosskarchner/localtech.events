"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { backend } from "@/lib/backend";
import { useViewer } from "./Viewer";

// Upvote toggle. Each user's votes are private (RLS: own rows only); the score is kept by a trigger.
export function VoteButton({ kind, id, score, authorId }: { kind: "topic" | "comment"; id: number; score: number; authorId: string }) {
  const v = useViewer();
  const router = useRouter();
  const [voted, setVoted] = useState(false);
  const [busy, setBusy] = useState(false);
  const table = kind === "topic" ? "topic_votes" : "comment_votes";
  const col = kind === "topic" ? "topic_id" : "comment_id";

  useEffect(() => {
    if (!v.userId) return;
    let live = true;
    backend().from(table).select(col).eq(col, id).eq("user_id", v.userId).maybeSingle().then(({ data }) => {
      if (live) setVoted(!!data);
    });
    return () => { live = false; };
  }, [v.userId, id, table, col]);

  const own = v.userId === authorId;
  return (
    <button
      aria-label={voted ? "Remove upvote" : "Upvote"}
      title={own ? "Your post" : voted ? "Remove upvote" : "Upvote"}
      disabled={busy || own}
      onClick={async () => {
        if (!v.userId) { router.push("/login"); return; }
        setBusy(true);
        const res = voted
          ? await backend().from(table).delete().eq(col, id).eq("user_id", v.userId)
          : kind === "topic"
          ? await backend().from("topic_votes").insert({ topic_id: id })
          : await backend().from("comment_votes").insert({ comment_id: id });
        if (!res.error) setVoted(!voted);
        setBusy(false);
        router.refresh();
      }}
      className={`h-5 w-4 shrink-0 pt-1 text-[10px] leading-none ${own ? "cursor-default text-stone-300" : voted ? "text-accent" : "text-stone-400 hover:text-accent"}`}
    >
      ▲<span className="sr-only">{score}</span>
    </button>
  );
}
