"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { backend, friendlyError } from "@/lib/backend";
import { useViewer } from "./Viewer";
import { TagField } from "./Tags";
import { parseTags } from "@/lib/tags";

export function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
}

export function GroupFields({ initial }: { initial?: { name?: string; slug?: string; tagline?: string | null; description?: string | null; website?: string | null; tags?: string[] } }) {
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [touched, setTouched] = useState(!!initial?.slug);
  return (
    <>
      <div>
        <label className="label" htmlFor="name">Group name</label>
        <input className="field" id="name" name="name" required minLength={3} maxLength={80} defaultValue={initial?.name}
          onChange={(e) => { if (!touched) setSlug(slugify(e.target.value)); }} />
      </div>
      {!initial?.slug && (
        <div>
          <label className="label" htmlFor="slug">Web address</label>
          <div className="flex items-center gap-1 font-mono text-sm">
            <span className="text-stone-500">/groups/</span>
            <input className="field" id="slug" name="slug" required pattern="[a-z0-9][a-z0-9-]{1,48}[a-z0-9]" value={slug}
              onChange={(e) => { setTouched(true); setSlug(e.target.value); }} />
          </div>
        </div>
      )}
      <div>
        <label className="label" htmlFor="tagline">One-line description</label>
        <input className="field" id="tagline" name="tagline" maxLength={160} defaultValue={initial?.tagline ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor="description">About the group <span className="font-normal text-stone-500">(Markdown)</span></label>
        <textarea className="field" id="description" name="description" rows={8} maxLength={10000} defaultValue={initial?.description ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor="website">Website <span className="font-normal text-stone-500">(optional)</span></label>
        <input className="field" id="website" name="website" type="url" placeholder="https://" defaultValue={initial?.website ?? ""} />
      </div>
      <TagField defaultValue={initial?.tags} hint="People who follow these tags see your events and discussions on their front page." />
    </>
  );
}

export function groupRowFrom(f: FormData) {
  return {
    name: String(f.get("name")).trim(),
    tagline: String(f.get("tagline") ?? "").trim() || null,
    description: String(f.get("description") ?? "").trim() || null,
    website: String(f.get("website") ?? "").trim() || null,
    tags: parseTags(String(f.get("tags") ?? "")),
  };
}

export function NewGroupForm() {
  const v = useViewer();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (v.loading) return <p className="text-stone-500">Checking sign-in…</p>;
  if (!v.userId) return <p>Please <a className="text-accent underline" href="/login">sign in</a> to start a group.</p>;
  if (!v.profile) return <p>Please <a className="text-accent underline" href="/welcome">pick a username</a> first.</p>;
  return (
    <form
      className="card mx-auto max-w-2xl space-y-4 p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true); setError("");
        const f = new FormData(e.currentTarget);
        const slug = String(f.get("slug")).trim();
        // A trigger makes the creator the group's 'creator' role and first member.
        const r = await backend().from("groups").insert({ ...groupRowFrom(f), slug });
        if (r.error) { setError(r.error.code === "WRITE_CONFLICT" ? "That web address is taken. Try another." : friendlyError(r.error)); setBusy(false); return; }
        await v.refresh();
        router.push(`/groups/${slug}`);
      }}
    >
      <h1 className="text-xl font-bold">Start a group</h1>
      <p className="text-sm text-stone-600">You&apos;ll be the group&apos;s creator, and you can invite other people to help manage it.</p>
      <GroupFields />
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="btn btn-accent" disabled={busy}>{busy ? "Creating…" : "Create group"}</button>
    </form>
  );
}
