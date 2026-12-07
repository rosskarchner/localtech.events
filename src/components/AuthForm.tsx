"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { backend, friendlyError } from "@/lib/backend";
import { useViewer } from "./Viewer";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const v = useViewer();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    const password = String(f.get("password"));
    const b = backend();
    if (mode === "signup") {
      const name = String(f.get("name")).trim();
      const r = await b.auth.signUp.email({ email, password, name });
      if (r.error) { setError(friendlyError(r.error)); setBusy(false); return; }
      if (!r.data?.session) {
        const s = await b.auth.signIn.email({ email, password });
        if (s.error) { setError(friendlyError(s.error)); setBusy(false); return; }
      }
      await v.refresh();
      router.push(`/welcome?name=${encodeURIComponent(name)}`);
      return;
    }
    const r = await b.auth.signIn.email({ email, password });
    if (r.error) { setError(friendlyError(r.error)); setBusy(false); return; }
    await v.refresh();
    router.push("/");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="card mx-auto max-w-sm space-y-4 p-6">
      <h1 className="text-xl font-bold">{mode === "login" ? "Sign in" : "Create an account"}</h1>
      {mode === "signup" && (
        <div>
          <label className="label" htmlFor="name">Your name</label>
          <input className="field" id="name" name="name" required maxLength={80} autoComplete="name" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="field" id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input className="field" id="password" name="password" type="password" required minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"} />
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="btn btn-accent w-full justify-center" disabled={busy}>
        {busy ? "Working…" : mode === "login" ? "Sign in" : "Create account"}
      </button>
      <p className="text-center text-sm text-stone-600">
        {mode === "login" ? (<>New here? <Link className="text-accent underline" href="/signup">Create an account</Link></>)
          : (<>Already have an account? <Link className="text-accent underline" href="/login">Sign in</Link></>)}
      </p>
      {mode === "login" && (
        <p className="rounded bg-amber-50 p-3 text-xs text-amber-900">
          Just looking around? Sign in as the demo user: <code>demo@localtech.events</code> / <code>demo-password-2026</code>
        </p>
      )}
    </form>
  );
}
