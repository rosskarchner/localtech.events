"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { backend, friendlyError } from "@/lib/backend";
import type { Group, GroupRole, Invitation, Profile } from "@/lib/types";
import { GroupFields, groupRowFrom } from "./NewGroupForm";
import { useViewer } from "./Viewer";

type Person = Pick<Profile, "id" | "username" | "display_name">;

export function GroupSettings({ group, roles, people }: { group: Group; roles: GroupRole[]; people: Person[] }) {
  const v = useViewer();
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [invites, setInvites] = useState<(Invitation & { invitee?: Person })[]>([]);
  const byId = new Map(people.map((p) => [p.id, p]));
  const isCreator = roles.some((r) => r.user_id === v.userId && r.role === "creator");

  const loadInvites = useCallback(async () => {
    const { data } = await backend().from("manager_invitations").select("*").eq("group_id", group.id).eq("status", "pending").order("created_at");
    const rows = (data ?? []) as Invitation[];
    const ids = rows.map((r) => r.invitee_id);
    const profiles = ids.length ? ((await backend().from("profiles").select("id,username,display_name").in("id", ids)).data ?? []) as Person[] : [];
    const pm = new Map(profiles.map((p) => [p.id, p]));
    setInvites(rows.map((r) => ({ ...r, invitee: pm.get(r.invitee_id) })));
  }, [group.id]);

  useEffect(() => {
    if (v.userId && v.managerOf.has(group.id)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadInvites();
    }
  }, [v.userId, v.managerOf, group.id, loadInvites]);

  if (v.loading) return <p className="text-stone-500">Checking sign-in…</p>;
  if (!v.managerOf.has(group.id)) return <p className="text-stone-600">Only this group&apos;s organizers can manage it.</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <form
        className="card space-y-4 p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(""); setMsg("");
          const r = await backend().from("groups").update(groupRowFrom(new FormData(e.currentTarget))).eq("id", group.id).select();
          if (r.error || !r.data?.length) setError(friendlyError(r.error) || "Not saved.");
          else { setMsg("Saved."); router.refresh(); }
        }}
      >
        <h2 className="text-lg font-bold">Group details</h2>
        <GroupFields initial={group} />
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {msg && <p className="text-sm text-green-700">{msg}</p>}
        <button className="btn btn-accent">Save changes</button>
      </form>

      <div className="space-y-6">
        <section className="card space-y-3 p-5">
          <h2 className="text-lg font-bold">Organizers</h2>
          <ul className="space-y-2 text-sm">
            {roles.map((r) => {
              const p = byId.get(r.user_id);
              const canRemove = r.role === "manager" && (isCreator || r.user_id === v.userId);
              return (
                <li key={r.user_id} className="flex items-center justify-between gap-2">
                  <span><span className="font-medium">{p?.display_name}</span> <span className="text-xs text-stone-500">@{p?.username} · {r.role === "creator" ? "founder" : "manager"}</span></span>
                  {canRemove && (
                    <button
                      className="text-xs text-red-700 hover:underline"
                      onClick={async () => {
                        const self = r.user_id === v.userId;
                        if (!confirm(self ? "Step down as a manager of this group?" : `Remove @${p?.username} as a manager?`)) return;
                        const res = await backend().from("group_roles").delete().eq("group_id", group.id).eq("user_id", r.user_id).select();
                        if (res.error || !res.data?.length) { setError("Couldn't remove that manager."); return; }
                        await v.refresh();
                        router.refresh();
                        if (self) router.push(`/groups/${group.slug}`);
                      }}
                    >
                      {r.user_id === v.userId ? "Step down" : "Remove"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card space-y-3 p-5">
          <h2 className="text-lg font-bold">Invite a manager</h2>
          <p className="text-sm text-stone-600">Managers can edit the group, schedule events, and moderate the forum. They must accept the invitation.</p>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setError(""); setMsg("");
              const form = e.currentTarget;
              const username = String(new FormData(form).get("username")).trim().replace(/^@/, "").toLowerCase();
              const { data: p } = await backend().from("profiles").select("id,username").eq("username", username).maybeSingle();
              if (!p) { setError(`No one with the username @${username}.`); return; }
              if (roles.some((r) => r.user_id === p.id)) { setError(`@${username} already helps run this group.`); return; }
              const r = await backend().from("manager_invitations").insert({ group_id: group.id, invitee_id: p.id });
              if (r.error) { setError(r.error.code === "WRITE_CONFLICT" ? `@${username} already has a pending invitation.` : friendlyError(r.error)); return; }
              setMsg(`Invited @${username}.`);
              form.reset();
              loadInvites();
            }}
          >
            <input className="field font-mono" name="username" placeholder="@username" required />
            <button className="btn">Invite</button>
          </form>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          {msg && <p className="text-sm text-green-700">{msg}</p>}
          {invites.length > 0 && (
            <div>
              <h3 className="mb-1 text-sm font-semibold">Pending</h3>
              <ul className="space-y-1 text-sm">
                {invites.map((i) => (
                  <li key={i.id} className="flex justify-between">
                    <span>@{i.invitee?.username ?? "unknown"}</span>
                    <button className="text-xs text-red-700 hover:underline" onClick={async () => {
                      await backend().from("manager_invitations").delete().eq("id", i.id);
                      loadInvites();
                    }}>Revoke</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
