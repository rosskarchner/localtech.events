/**
 * Populates a backend with fictional demo data: users, groups, managers, members, recurring and one-off
 * events, RSVPs, topics, threaded comments and votes.
 *
 * Writes go through the service_role (SigV4-signed, bypasses RLS) Data API client, and users are created
 * with createServerAdmin. Never ship this to the browser.
 *
 *   Local:    AMPLIFY_BACKEND_URL=http://localhost:3001 npx tsx scripts/seed.ts
 *   Deployed: AWS_REGION=us-east-1 AMPLIFY_BACKEND_URL=<branch backend URL> npx tsx scripts/seed.ts
 *
 * It refuses to run if groups already exist, unless SEED_FORCE=1 (users are looked up by email, so re-runs
 * do not duplicate accounts).
 */
import { randomBytes } from "node:crypto";
import { faker } from "@faker-js/faker";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { createServerAdmin } from "@aws-amplifygen3/auth-js/server";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { occurrences, zonedToUtc, HORIZON_DAYS } from "../src/lib/recurrence";
import { COMMENTS, GROUPS, LINKS, TOPIC_BODIES, TOWN_SQUARE } from "./seed-content";

const url = process.env.AMPLIFY_BACKEND_URL;
if (!url) throw new Error("Set AMPLIFY_BACKEND_URL");
const TZ = process.env.SITE_TIMEZONE ?? "America/New_York";
const DEMO_EMAIL = "demo@localtech.events";
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "demo-password-2026";
const USER_COUNT = 48;
const DAY = 86400000;
const now = Date.now();

faker.seed(20261207);
const db = createClient(url, { awsCredentialsProvider: fromNodeProviderChain() });
const admin = createServerAdmin({ baseUrl: `${url}/auth`, awsCredentialsProvider: fromNodeProviderChain() } as Parameters<typeof createServerAdmin>[0]);

function check<T>(r: { data: T; error: { message: string } | null }, what: string): T {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data;
}
const pick = <T,>(a: T[]) => a[Math.floor(faker.number.float() * a.length)];
const sample = <T,>(a: T[], n: number) => faker.helpers.arrayElements(a, Math.min(n, a.length));
const iso = (ms: number) => new Date(ms).toISOString();

async function ensureUser(email: string, name: string, password: string) {
  const found = check(await admin.listUsers({ search: { field: "email", value: email } }), "listUsers");
  const existing = found.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (existing) return existing.id;
  const created = check(await admin.createUser({ email, password, name, data: { emailVerified: true } }), `createUser ${email}`);
  return created.user!.id;
}

async function insert<T = unknown>(table: string, rows: Record<string, unknown>[], select = "*"): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < rows.length; i += 200) {
    const r = await db.from(table).insert(rows.slice(i, i + 200)).select(select);
    out.push(...((check(r as unknown as { data: T[]; error: { message: string } | null }, `insert ${table}`)) ?? []));
  }
  return out;
}

async function main() {
  const existing = check(await db.from("groups").select("id", { count: "exact" }).limit(1), "groups");
  if (existing?.length && process.env.SEED_FORCE !== "1") {
    console.log("Groups already exist; not seeding again (set SEED_FORCE=1 to override).");
    return;
  }

  // ---------------------------------------------------------------- users + profiles
  console.log("users…");
  const people: { id: string; username: string; name: string }[] = [];
  const demoId = await ensureUser(DEMO_EMAIL, "Demo User", DEMO_PASSWORD);
  people.push({ id: demoId, username: "demo_user", name: "Demo User" });
  const usedNames = new Set(["demo_user"]);
  for (let i = 0; i < USER_COUNT; i++) {
    const first = faker.person.firstName();
    const last = faker.person.lastName();
    let username = `${first}_${last}`.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20);
    while (usedNames.has(username)) username = `${username.slice(0, 18)}${faker.number.int({ min: 2, max: 99 })}`;
    usedNames.add(username);
    const email = `${username}@example.com`;
    const id = await ensureUser(email, `${first} ${last}`, randomBytes(18).toString("base64url"));
    people.push({ id, username, name: `${first} ${last}` });
  }
  const profileRows = people.map((p, i) => ({
    id: p.id,
    username: p.username,
    display_name: p.name,
    bio: i === 0 ? "I'm the shared demo account. Feel free to sign in as me and click around." : faker.helpers.maybe(() => `${faker.person.jobTitle()}. ${faker.helpers.arrayElement(["Into", "Learning", "Writing about", "Teaching"])} ${faker.helpers.arrayElement(["Rust", "civic tech", "data viz", "accessibility", "cloud costs", "game design", "Python", "hardware"])}.`, { probability: 0.7 }) ?? null,
    created_at: iso(now - faker.number.int({ min: 20, max: 400 }) * DAY),
  }));
  check(await db.from("profiles").upsert(profileRows), "profiles");
  const others = people.slice(1);

  // ---------------------------------------------------------------- groups, roles, members
  console.log("groups…");
  const groupIds = new Map<string, number>();
  const membersOf = new Map<number, string[]>();
  const managersOf = new Map<number, string[]>();
  for (const [gi, g] of GROUPS.entries()) {
    const creator = gi === 0 ? people[0] : others[(gi * 7) % others.length];
    const [row] = await insert<{ id: number }>("groups", [{
      slug: g.slug, name: g.name, tags: g.tags, tagline: g.tagline, description: g.description, website: g.website ?? null,
      created_by: creator.id, created_at: iso(now - faker.number.int({ min: 120, max: 700 }) * DAY),
    }], "id");
    groupIds.set(g.slug, row.id);
    // creator role + membership come from the trigger. Add 0–2 managers and a membership list.
    const mgrs = sample(others.filter((p) => p.id !== creator.id), faker.number.int({ min: 0, max: 2 }));
    if (mgrs.length) {
      await insert("group_roles", mgrs.map((m) => ({ group_id: row.id, user_id: m.id, role: "manager", invited_by: creator.id })));
      await insert("manager_invitations", mgrs.map((m) => ({ group_id: row.id, invitee_id: m.id, invited_by: creator.id, status: "accepted" })));
    }
    const pool = sample(others.filter((p) => p.id !== creator.id), faker.number.int({ min: 8, max: 30 }));
    const memberIds = [...new Set([...mgrs.map((m) => m.id), ...pool.map((p) => p.id)])];
    await insert("group_members", memberIds.map((uid) => ({ group_id: row.id, user_id: uid, joined_at: iso(now - faker.number.int({ min: 1, max: 300 }) * DAY) })));
    membersOf.set(row.id, [creator.id, ...memberIds]);
    managersOf.set(row.id, [creator.id, ...mgrs.map((m) => m.id)]);
  }
  // The demo user: founder of the first group, a member of a few more, and holding one pending manager invitation.
  const demoGroups = [GROUPS[2].slug, GROUPS[3].slug, GROUPS[10].slug].map((s) => groupIds.get(s)!);
  check(await db.from("group_members").upsert(demoGroups.map((gid) => ({ group_id: gid, user_id: demoId }))), "demo memberships");
  demoGroups.forEach((gid) => membersOf.get(gid)!.push(demoId));
  const inviteGroup = groupIds.get(GROUPS[3].slug)!;
  await insert("manager_invitations", [{ group_id: inviteGroup, invitee_id: demoId, invited_by: managersOf.get(inviteGroup)![0], status: "pending" }]);

  // ---------------------------------------------------------------- events
  console.log("events…");
  const eventRows: Record<string, unknown>[] = [];
  for (const g of GROUPS) {
    const gid = groupIds.get(g.slug)!;
    const creator = managersOf.get(gid)![0];
    for (const s of g.series) {
      const [h, m] = s.firstLocal.split(":").map(Number);
      const start = new Date(now - 90 * DAY);
      const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(start).split("-").map(Number);
      const firstStartsAt = zonedToUtc(p[0], p[1], p[2], h, m, TZ);
      const series = {
        group_id: gid, title: s.title, description: s.description, venue_name: s.venue === "Online" ? null : s.venue,
        address: s.address || null, online_url: s.online ?? null, rrule: s.rule, first_starts_at: firstStartsAt.toISOString(),
        duration_minutes: s.minutes, timezone: TZ, until: null, created_by: creator, tags: [] as string[],
      };
      const [sr] = await insert<{ id: number }>("event_series", [series], "id");
      for (const o of occurrences(series, firstStartsAt, new Date(now + HORIZON_DAYS * DAY))) {
        eventRows.push({ ...series, rrule: undefined, first_starts_at: undefined, duration_minutes: undefined, timezone: undefined, until: undefined,
          series_id: sr.id, starts_at: o.starts_at.toISOString(), ends_at: o.ends_at.toISOString() });
      }
    }
    for (const o of g.oneOffs) {
      const daysOut = faker.number.int({ min: -40, max: 45 });
      const day = new Date(now + daysOut * DAY);
      const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(day).split("-").map(Number);
      const weekend = [0, 6].includes(new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay());
      const startsAt = zonedToUtc(p[0], p[1], p[2], weekend ? 10 : 18, weekend ? 0 : 30, TZ);
      eventRows.push({ group_id: gid, title: o.title, tags: o.tags ?? [], description: o.description, venue_name: o.venue, address: o.address, online_url: o.online ?? null,
        starts_at: startsAt.toISOString(), ends_at: new Date(+startsAt + o.minutes * 60000).toISOString(), created_by: creator });
    }
  }
  for (const r of eventRows) for (const k of Object.keys(r)) if (r[k] === undefined) delete r[k];
  const events = await insert<{ id: number; group_id: number; starts_at: string }>("events", eventRows, "id,group_id,starts_at");
  // Cancel one upcoming recurring date so the canceled state shows up.
  const toCancel = events.find((e) => +new Date(e.starts_at) > now + 10 * DAY);
  if (toCancel) check(await db.from("events").update({ canceled: true }).eq("id", toCancel.id), "cancel one");

  console.log("rsvps…");
  const rsvpRows: Record<string, unknown>[] = [];
  for (const e of events) {
    const t = +new Date(e.starts_at);
    if (t < now - 60 * DAY || t > now + 35 * DAY) continue;
    const near = t < now + 14 * DAY ? 1 : 0.4;
    const pool = membersOf.get(e.group_id)!;
    for (const uid of sample(pool, Math.round(faker.number.int({ min: 2, max: Math.max(3, pool.length * 0.6) }) * near))) {
      rsvpRows.push({ event_id: e.id, user_id: uid, status: faker.helpers.weightedArrayElement([{ value: "going", weight: 4 }, { value: "maybe", weight: 1 }]),
        created_at: iso(Math.min(now, t - faker.number.int({ min: 1, max: 20 }) * DAY)) });
    }
  }
  await insert("rsvps", rsvpRows);

  // ---------------------------------------------------------------- tag follows
  const allTags = [...new Set(GROUPS.flatMap((g) => g.tags))];
  const follows: Record<string, unknown>[] = [{ user_id: demoId, tag: "civic-tech" }, { user_id: demoId, tag: "ai" }, { user_id: demoId, tag: "workshop" }];
  for (const p of others) for (const t of sample(allTags, faker.number.int({ min: 0, max: 5 }))) follows.push({ user_id: p.id, tag: t });
  await insert("tag_follows", follows);

  // ---------------------------------------------------------------- forum
  console.log("topics…");
  type TopicSeed = { tags: string[]; group_id: number | null; title: string; body: string | null; url: string | null; author: string; created: number };
  const topicSeeds: TopicSeed[] = [];
  for (const g of GROUPS) {
    const gid = groupIds.get(g.slug)!;
    for (const title of g.topics) {
      const hasLink = faker.number.float() < 0.3;
      topicSeeds.push({ group_id: gid, tags: sample(g.tags, faker.number.int({ min: 0, max: 2 })), title, url: hasLink ? pick(LINKS) : null, body: hasLink && faker.number.float() < 0.5 ? null : pick(TOPIC_BODIES),
        author: pick(membersOf.get(gid)!), created: now - faker.number.float({ min: 0.05, max: 21 }) * DAY });
    }
  }
  for (const t of TOWN_SQUARE) {
    topicSeeds.push({ group_id: null, tags: t.tags ?? [], title: t.title, url: null, body: t.body || null, author: pick(others).id, created: now - faker.number.float({ min: 0.1, max: 25 }) * DAY });
  }
  const topics = await insert<{ id: number; group_id: number | null; created_at: string; author_id: string }>("topics",
    topicSeeds.map((t) => ({ group_id: t.group_id, tags: t.tags, title: t.title, url: t.url, body: t.body, author_id: t.author,
      created_at: iso(t.created), last_activity_at: iso(t.created) })), "id,group_id,created_at,author_id");

  console.log("comments…");
  const allIds = people.map((p) => p.id);
  for (const t of topics) {
    const voters = t.group_id ? membersOf.get(t.group_id)! : allIds;
    const created = +new Date(t.created_at);
    const n = faker.helpers.weightedArrayElement([{ value: 0, weight: 2 }, { value: 2, weight: 3 }, { value: 5, weight: 3 }, { value: 9, weight: 2 }, { value: 14, weight: 1 }]);
    const made: { id: number; created: number }[] = [];
    for (let i = 0; i < n; i++) {
      const parent = made.length && faker.number.float() < 0.45 ? pick(made) : null;
      const after = parent ? parent.created : created;
      const when = Math.min(now - 60000, after + faker.number.float({ min: 0.02, max: 1.5 }) * DAY * (faker.number.float() < 0.15 ? 4 : 1));
      const [c] = await insert<{ id: number }>("comments", [{ topic_id: t.id, parent_id: parent?.id ?? null, author_id: pick(voters), body: pick(COMMENTS), created_at: iso(when) }], "id");
      made.push({ id: c.id, created: when });
    }
    const tv = sample(voters.filter((u) => u !== t.author_id), faker.number.int({ min: 0, max: Math.min(24, voters.length - 1) }));
    if (tv.length) await insert("topic_votes", tv.map((u) => ({ topic_id: t.id, user_id: u })));
    const cv: Record<string, unknown>[] = [];
    for (const c of made) for (const u of sample(voters, faker.number.int({ min: 0, max: 6 }))) cv.push({ comment_id: c.id, user_id: u });
    if (cv.length) await insert("comment_votes", cv);
  }

  console.log(`done: ${people.length} users, ${GROUPS.length} groups, ${events.length} events, ${rsvpRows.length} RSVPs, ${topics.length} topics`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
