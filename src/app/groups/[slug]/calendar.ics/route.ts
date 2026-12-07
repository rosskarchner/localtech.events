import { groupBySlug, upcomingEvents } from "@/lib/queries";
import { icsResponse } from "@/lib/ics";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/groups/[slug]/calendar.ics">) {
  const { slug } = await ctx.params;
  const g = await groupBySlug(slug);
  if (!g) return new Response("Not found", { status: 404 });
  return icsResponse(g.name, await upcomingEvents({ groupId: g.id, limit: 500 }), `${g.slug}.ics`);
}
