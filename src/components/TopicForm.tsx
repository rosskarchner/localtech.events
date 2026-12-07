"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { backend, friendlyError } from "@/lib/backend";
import { useViewer } from "./Viewer";
import { TagField } from "./Tags";
import { parseTags } from "@/lib/tags";

export function TopicForm({ groups, initialGroup }: { groups: { id: number; name: string; slug: string }[]; initialGroup?: number }) {
  const v = useViewer();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (v.loading) return <p className="text-stone-500">Checking sign-in…</p>;
  if (!v.userId) return <p>Please <a className="text-accent underline" href="/login">sign in</a> to post.</p>;
  if (!v.profile) return <p>Please <a className="text-accent underline" href="/welcome">pick a username</a> first.</p>;
  return (
    <form
      className="card mx-auto max-w-2xl space-y-4 p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true); setError("");
        const f = new FormData(e.currentTarget);
        const url = String(f.get("url") ?? "").trim() || null;
        const body = String(f.get("body") ?? "").trim() || null;
        if (!url && !body) { setError("Add a link, some text, or both."); setBusy(false); return; }
        const g = String(f.get("group_id"));
        const r = await backend().from("topics").insert({ title: String(f.get("title")).trim(), url, body, group_id: g ? Number(g) : null, tags: parseTags(String(f.get("tags") ?? "")) }).select("id").single();
        if (r.error) { setError(friendlyError(r.error)); setBusy(false); return; }
        router.push(`/t/${(r.data as { id: number }).id}`);
      }}
    >
      <h1 className="text-xl font-bold">Start a discussion</h1>
      <div>
        <label className="label" htmlFor="group_id">Where</label>
        <select className="field" id="group_id" name="group_id" defaultValue={initialGroup ?? ""}>
          <option value="">Town Square (site-wide)</option>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="title">Title</label>
        <input className="field" id="title" name="title" required minLength={3} maxLength={200} />
      </div>
      <div>
        <label className="label" htmlFor="url">Link <span className="font-normal text-stone-500">(optional)</span></label>
        <input className="field" id="url" name="url" type="url" placeholder="https://" />
      </div>
      <div>
        <label className="label" htmlFor="body">Text <span className="font-normal text-stone-500">(Markdown, optional if you add a link)</span></label>
        <textarea className="field" id="body" name="body" rows={8} maxLength={20000} />
      </div>
      <TagField />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="btn btn-accent" disabled={busy}>{busy ? "Posting…" : "Post"}</button>
    </form>
  );
}
