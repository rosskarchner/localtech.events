"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { backend, friendlyError } from "@/lib/backend";
import { useViewer } from "./Viewer";

export function CommentForm({ topicId, parentId, onDone, autoFocus }: { topicId: number; parentId?: number; onDone?: () => void; autoFocus?: boolean }) {
  const v = useViewer();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (v.loading) return null;
  if (!v.userId) return <p className="text-sm text-stone-600"><a className="text-accent underline" href="/login">Sign in</a> to join the conversation.</p>;
  if (!v.profile) return <p className="text-sm text-stone-600"><a className="text-accent underline" href="/welcome">Pick a username</a> to comment.</p>;
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true); setError("");
        const form = e.currentTarget;
        const body = String(new FormData(form).get("body")).trim();
        const r = await backend().from("comments").insert({ topic_id: topicId, parent_id: parentId ?? null, body });
        setBusy(false);
        if (r.error) { setError(friendlyError(r.error)); return; }
        form.reset();
        onDone?.();
        router.refresh();
      }}
    >
      <textarea className="field" name="body" rows={parentId ? 3 : 4} required maxLength={10000} autoFocus={autoFocus} placeholder={parentId ? "Reply…" : "Add a comment (Markdown)…"} />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? "Posting…" : parentId ? "Reply" : "Comment"}</button>
    </form>
  );
}
