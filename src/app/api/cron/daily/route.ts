import { timingSafeEqual } from "node:crypto";
import { adminDb } from "@/lib/admin";
import { extendSeries } from "@/lib/maintenance";

export const dynamic = "force-dynamic";

// Called once a day by a scheduled GitHub Actions workflow. It tops up recurring events, and the
// regular use keeps the free-plan backend from pausing while the demo is idle.
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = req.headers.get("x-cron-secret") ?? "";
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const added = await extendSeries(adminDb());
  return Response.json({ ok: true, added });
}
