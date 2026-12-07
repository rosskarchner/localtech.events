import "server-only";
import ical from "ical-generator";
import { site } from "./config";
import type { EventRow } from "./types";

export function icsResponse(name: string, events: EventRow[], filename: string) {
  const cal = ical({ name, prodId: { company: "localtech.events", product: site.name }, timezone: site.timezone, ttl: 3600 });
  for (const e of events) {
    cal.createEvent({
      id: `event-${e.id}@${new URL(site.url).hostname}`,
      start: new Date(e.starts_at),
      end: new Date(e.ends_at),
      summary: `${e.canceled ? "CANCELED: " : ""}${e.title} (${e.group_name})`,
      description: `${site.demo ? "[DEMO DATA, NOT A REAL EVENT] " : ""}${e.description ?? ""}\n\n${site.url}/events/${e.id}`,
      location: [e.venue_name, e.address].filter(Boolean).join(", ") || e.online_url || undefined,
      url: `${site.url}/events/${e.id}`,
    });
  }
  return new Response(cal.toString(), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `inline; filename="${filename}"`,
      "cache-control": "public, max-age=900",
    },
  });
}
