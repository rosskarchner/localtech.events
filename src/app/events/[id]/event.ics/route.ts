import { event } from "@/lib/queries";
import { icsResponse } from "@/lib/ics";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/events/[id]/event.ics">) {
  const { id } = await ctx.params;
  const e = await event(Number(id));
  if (!e) return new Response("Not found", { status: 404 });
  return icsResponse(e.title, [e], `event-${e.id}.ics`);
}
