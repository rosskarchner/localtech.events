"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { backend } from "@/lib/backend";
import { useViewer } from "./Viewer";

export function JoinButton({ groupId }: { groupId: number }) {
  const v = useViewer();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (v.loading) return null;
  const member = v.memberOf.has(groupId);
  const manager = v.managerOf.has(groupId);
  if (manager) return <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">You help run this group</span>;
  return (
    <button
      className={member ? "btn btn-ghost" : "btn btn-accent"}
      disabled={busy}
      onClick={async () => {
        if (!v.userId) { router.push("/login"); return; }
        setBusy(true);
        if (member) await backend().from("group_members").delete().eq("group_id", groupId).eq("user_id", v.userId);
        else await backend().from("group_members").insert({ group_id: groupId });
        await v.refresh();
        setBusy(false);
        router.refresh();
      }}
    >
      {member ? "Leave group" : "Join group"}
    </button>
  );
}
