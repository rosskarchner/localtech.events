import type { createClient } from "@aws-amplifygen3/backend-client-js";
import { HORIZON_DAYS, occurrences } from "./recurrence";
import type { Series } from "./types";

type Client = ReturnType<typeof createClient>;

// Materialize recurring-series dates out to HORIZON_DAYS ahead. Idempotent: (series_id, starts_at) is unique
// and we only insert dates after the latest one already stored.
export async function extendSeries(client: Client) {
  const { data, error } = await client.from("event_series").select("*");
  if (error) throw new Error(`series: ${error.message}`);
  const horizon = new Date(Date.now() + HORIZON_DAYS * 86400000);
  let added = 0;
  for (const s of (data ?? []) as (Series & { created_by: string })[]) {
    if (s.until && new Date(s.until) < new Date()) continue;
    const { data: last } = await client.from("events").select("starts_at").eq("series_id", s.id).order("starts_at", { ascending: false }).limit(1).maybeSingle();
    const from = last ? new Date(new Date((last as { starts_at: string }).starts_at).getTime() + 60000) : new Date();
    const occ = occurrences(s, from, horizon);
    if (!occ.length) continue;
    const rows = occ.map((o) => ({
      group_id: s.group_id, series_id: s.id, title: s.title, description: s.description, venue_name: s.venue_name,
      address: s.address, online_url: s.online_url, tags: s.tags ?? [], starts_at: o.starts_at.toISOString(), ends_at: o.ends_at.toISOString(), created_by: s.created_by,
    }));
    const r = await client.from("events").insert(rows);
    if (r.error) throw new Error(`events for series ${s.id}: ${r.error.message}`);
    added += rows.length;
  }
  return added;
}
