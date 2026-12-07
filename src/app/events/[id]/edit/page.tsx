import { notFound } from "next/navigation";
import { event } from "@/lib/queries";
import { db } from "@/lib/server";
import { site } from "@/lib/config";
import { EventForm } from "@/components/EventForm";

export const dynamic = "force-dynamic";

export default async function EditEvent({ params }: PageProps<"/events/[id]/edit">) {
  const { id } = await params;
  const e = await event(Number(id));
  if (!e) notFound();
  const own = await db().from("events").select("tags").eq("id", e.id).single();
  e.tags = (own.data as { tags: string[] } | null)?.tags ?? [];
  return <EventForm groupId={e.group_id} groupSlug={e.group_slug} timezone={site.timezone} existing={e} />;
}
