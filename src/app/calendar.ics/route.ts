import { upcomingEvents } from "@/lib/queries";
import { icsResponse } from "@/lib/ics";
import { site } from "@/lib/config";

export const dynamic = "force-dynamic";

export async function GET() {
  return icsResponse(`${site.name}`, await upcomingEvents({ days: 90, limit: 1000 }), "localtech.ics");
}
