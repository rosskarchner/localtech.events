"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { backend } from "@/lib/backend";
import type { Invitation } from "@/lib/types";
import { useViewer } from "./Viewer";

type Row = Invitation & { group?: { name: string; slug: string }; inviter?: { username: string; display_name: string } };

export function Invitations() {
  const v = useViewer();
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);

  const load = useCallback(async () => {
    if (!v.userId) return;
    const b = backend();
    const { data } = await b.from("manager_invitations").select("*").eq("invitee_id", v.userId).eq("status", "pending").order("created_at");
    const inv = (data ?? []) as Invitation[];
    const [groups, inviters] = await Promise.all([
      inv.length ? b.from("groups").select("id,name,slug").in("id", inv.map((i) => i.group_id)) : Promise.resolve({ data: [] }),
      inv.length ? b.from("profiles").select("id,username,display_name").in("id", inv.map((i) => i.invited_by)) : Promise.resolve({ data: [] }),
    ]);
    const gm = new Map(((groups.data ?? []) as { id: number; name: string; slug: string }[]).map((g) => [g.id, g]));
    const pm = new Map(((inviters.data ?? []) as { id: string; username: string; display_name: string }[]).map((p) => [p.id, p]));
    setRows(inv.map((i) => ({ ...i, group: gm.get(i.group_id), inviter: pm.get(i.invited_by) })));
  }, [v.userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  if (v.loading) return <p className="text-stone-500">Checking sign-in…</p>;
  if (!v.userId) return <p>Please <Link className="text-accent underline" href="/login">sign in</Link>.</p>;

  async function respond(id: number, status: "accepted" | "declined", slug?: string) {
    // RLS lets only the invitee move their own pending invitation to accepted or declined;
    // a trigger then grants the manager role.
    await backend().from("manager_invitations").update({ status }).eq("id", id);
    await v.refresh();
    if (status === "accepted" && slug) router.push(`/groups/${slug}/settings`);
    else load();
  }

  return (
    <div className="card mx-auto max-w-2xl p-6">
      <h1 className="mb-4 text-xl font-bold">Manager invitations</h1>
      {rows === null ? <p className="text-stone-500">Loading…</p> : rows.length === 0 ? <p className="text-stone-600">No pending invitations.</p> : (
        <ul className="divide-y divide-stone-200">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <Link href={`/groups/${r.group?.slug}`} className="font-semibold hover:text-accent">{r.group?.name}</Link>
                <div className="text-sm text-stone-600">Invited by {r.inviter?.display_name} (@{r.inviter?.username})</div>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-accent" onClick={() => respond(r.id, "accepted", r.group?.slug)}>Accept</button>
                <button className="btn btn-ghost" onClick={() => respond(r.id, "declined")}>Decline</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
