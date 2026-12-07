"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { backend } from "@/lib/backend";
import { useViewer } from "./Viewer";

export function FollowTag({ tag, compact = false }: { tag: string; compact?: boolean }) {
  const v = useViewer();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (v.loading) return null;
  const following = v.followedTags.has(tag);
  return (
    <button
      disabled={busy}
      className={compact ? `text-xs font-semibold ${following ? "text-stone-500" : "text-accent"} hover:underline` : following ? "btn btn-ghost" : "btn btn-accent"}
      onClick={async () => {
        if (!v.userId) { router.push("/login"); return; }
        setBusy(true);
        if (following) await backend().from("tag_follows").delete().eq("tag", tag).eq("user_id", v.userId);
        else await backend().from("tag_follows").insert({ tag });
        await v.refresh();
        setBusy(false);
        router.refresh();
      }}
    >
      {following ? (compact ? "unfollow" : "Following ✓") : compact ? "follow" : `Follow #${tag}`}
    </button>
  );
}
