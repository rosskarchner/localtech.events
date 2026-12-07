"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { backend } from "@/lib/backend";
import { useViewer } from "./Viewer";

export function UserMenu() {
  const v = useViewer();
  const router = useRouter();
  if (v.loading) return <span className="text-sm text-stone-400">…</span>;
  if (!v.userId) {
    return (
      <div className="flex items-center gap-3 text-sm">
        <Link href="/login" className="hover:underline">Sign in</Link>
        <Link href="/signup" className="rounded bg-stone-900 px-3 py-1.5 font-medium text-white hover:bg-stone-700">Join</Link>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 text-sm">
      {v.pendingInvites > 0 && (
        <Link href="/invitations" className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900 hover:bg-amber-200">
          {v.pendingInvites} invitation{v.pendingInvites === 1 ? "" : "s"}
        </Link>
      )}
      {v.profile ? (
        <Link href={`/u/${v.profile.username}`} className="font-medium hover:underline">@{v.profile.username}</Link>
      ) : (
        <Link href="/welcome" className="font-medium text-amber-700 hover:underline">Finish profile</Link>
      )}
      <button
        className="text-stone-500 hover:underline"
        onClick={async () => {
          await backend().auth.signOut();
          await v.refresh();
          router.refresh();
        }}
      >
        Sign out
      </button>
    </div>
  );
}
