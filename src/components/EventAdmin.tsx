"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { backend } from "@/lib/backend";
import { ManagerOnly } from "./Viewer";

export function EventAdmin({ id, groupId, groupSlug, canceled, seriesId }: { id: number; groupId: number; groupSlug: string; canceled: boolean; seriesId: number | null }) {
  const router = useRouter();
  return (
    <ManagerOnly groupId={groupId}>
      <div className="flex flex-wrap gap-2 rounded border border-dashed border-stone-300 p-3 text-sm">
        <span className="font-semibold text-stone-500">Organizer tools:</span>
        <Link href={`/events/${id}/edit`} className="text-accent hover:underline">Edit</Link>
        <button className="text-accent hover:underline" onClick={async () => {
          await backend().from("events").update({ canceled: !canceled }).eq("id", id);
          router.refresh();
        }}>{canceled ? "Restore this date" : "Cancel this date"}</button>
        <button className="text-red-700 hover:underline" onClick={async () => {
          if (!confirm("Delete this event and its RSVPs?")) return;
          await backend().from("events").delete().eq("id", id);
          router.push(`/groups/${groupSlug}/events`);
        }}>Delete</button>
        {seriesId && (
          <button className="text-red-700 hover:underline" onClick={async () => {
            if (!confirm("End this recurring series? Future dates will be deleted; past ones are kept.")) return;
            const b = backend();
            await b.from("event_series").update({ until: new Date().toISOString() }).eq("id", seriesId);
            await b.from("events").delete().eq("series_id", seriesId).gt("starts_at", new Date().toISOString());
            router.push(`/groups/${groupSlug}/events`);
          }}>End series</button>
        )}
      </div>
    </ManagerOnly>
  );
}
