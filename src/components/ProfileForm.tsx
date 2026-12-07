"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { backend, friendlyError } from "@/lib/backend";
import { useViewer } from "./Viewer";

export function ProfileForm({ suggestedName = "" }: { suggestedName?: string }) {
  const v = useViewer();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (v.loading) return <p className="text-stone-500">Checking sign-in…</p>;
  if (!v.userId) return <p>Please <a className="text-accent underline" href="/login">sign in</a> first.</p>;
  const p = v.profile;
  const suggested = suggestedName.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24);

  return (
    <form
      className="card mx-auto max-w-md space-y-4 p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true); setError("");
        const f = new FormData(e.currentTarget);
        const row = {
          id: v.userId!,
          username: String(f.get("username")).trim().toLowerCase(),
          display_name: String(f.get("display_name")).trim(),
          bio: String(f.get("bio") ?? "").trim() || null,
        };
        if (!/^[a-z0-9_]{3,24}$/.test(row.username)) { setError("Usernames are 3–24 lowercase letters, digits or underscores."); setBusy(false); return; }
        const r = await backend().from("profiles").upsert(row);
        if (r.error) { setError(r.error.code === "WRITE_CONFLICT" || r.error.code === "23505" ? "That username is taken." : friendlyError(r.error)); setBusy(false); return; }
        await v.refresh();
        router.push(`/u/${row.username}`);
        router.refresh();
      }}
    >
      <h1 className="text-xl font-bold">{p ? "Edit your profile" : "Pick a username"}</h1>
      <div>
        <label className="label" htmlFor="username">Username</label>
        <input className="field font-mono" id="username" name="username" required pattern="[a-z0-9_]{3,24}" defaultValue={p?.username ?? suggested} readOnly={!!p} />
        {p && <p className="mt-1 text-xs text-stone-500">Usernames can&apos;t be changed.</p>}
      </div>
      <div>
        <label className="label" htmlFor="display_name">Display name</label>
        <input className="field" id="display_name" name="display_name" required maxLength={80} defaultValue={p?.display_name ?? suggestedName} />
      </div>
      <div>
        <label className="label" htmlFor="bio">About you <span className="font-normal text-stone-500">(optional)</span></label>
        <textarea className="field" id="bio" name="bio" rows={4} maxLength={1000} defaultValue={p?.bio ?? ""} />
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="btn btn-accent" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
    </form>
  );
}
