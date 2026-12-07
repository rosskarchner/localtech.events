"use client";
import Link from "next/link";
import { useViewer } from "./Viewer";

export function OwnProfileLink({ userId }: { userId: string }) {
  const v = useViewer();
  if (v.userId !== userId) return null;
  return (
    <div className="flex gap-3 text-sm">
      <Link href="/welcome" className="text-accent underline">Edit profile</Link>
      <Link href="/invitations" className="text-accent underline">Invitations</Link>
    </div>
  );
}
