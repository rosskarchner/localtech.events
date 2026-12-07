import { notFound } from "next/navigation";
import { groupBySlug } from "@/lib/queries";
import { site } from "@/lib/config";
import { EventForm } from "@/components/EventForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "New event" };

export default async function NewEvent({ searchParams }: PageProps<"/events/new">) {
  const { group } = await searchParams;
  const g = typeof group === "string" ? await groupBySlug(group) : null;
  if (!g) notFound();
  return (
    <div>
      <p className="mb-3 text-center text-sm text-stone-500">for <strong>{g.name}</strong></p>
      <EventForm groupId={g.id} groupSlug={g.slug} timezone={site.timezone} />
    </div>
  );
}
