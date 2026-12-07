import "server-only";
import { notFound } from "next/navigation";
import { groupBySlug } from "./queries";

export async function loadGroup(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const g = await groupBySlug(slug);
  if (!g) notFound();
  return g;
}
