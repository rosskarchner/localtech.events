import "server-only";
import { db, must } from "./server";
import type { EventRow, Group, GroupRole, Profile, Series, Topic, Comment } from "./types";

const DAY = 86400000;

export async function upcomingEvents(opts: { days?: number; groupId?: number; limit?: number } = {}) {
  let q = db().from("event_feed").select("*")
    .gte("ends_at", new Date().toISOString())
    .eq("canceled", false)
    .order("starts_at", { ascending: true })
    .limit(opts.limit ?? 200);
  if (opts.days) q = q.lte("starts_at", new Date(Date.now() + opts.days * DAY).toISOString());
  if (opts.groupId) q = q.eq("group_id", opts.groupId);
  return must(await q, "upcoming events") as EventRow[];
}

export async function pastEvents(groupId: number, limit = 10) {
  return must(
    await db().from("event_feed").select("*").eq("group_id", groupId)
      .lt("starts_at", new Date().toISOString()).order("starts_at", { ascending: false }).limit(limit),
    "past events",
  ) as EventRow[];
}

export async function topics(opts: { sort: "hot" | "new" | "active"; groupId?: number | null; limit?: number; authorId?: string }) {
  let q = db().from("topic_feed").select("*").limit(opts.limit ?? 30);
  if (opts.groupId !== undefined) q = opts.groupId === null ? q.is("group_id", null) : q.eq("group_id", opts.groupId);
  if (opts.authorId) q = q.eq("author_id", opts.authorId);
  if (opts.sort === "hot") q = q.order("hot", { ascending: false });
  if (opts.sort === "new") q = q.order("created_at", { ascending: false });
  if (opts.sort === "active") q = q.gt("comment_count", 0).order("last_activity_at", { ascending: false });
  return must(await q, "topics") as Topic[];
}

export async function topic(id: number) {
  return must(await db().from("topic_feed").select("*").eq("id", id).maybeSingle(), "topic") as Topic | null;
}

export async function commentsFor(topicId: number) {
  return must(await db().from("comments").select("*").eq("topic_id", topicId).order("created_at"), "comments") as Comment[];
}

export async function groups() {
  return must(await db().from("group_directory").select("*").order("member_count", { ascending: false }), "groups") as Group[];
}

export async function groupBySlug(slug: string) {
  return must(await db().from("group_directory").select("*").eq("slug", slug).maybeSingle(), "group") as Group | null;
}

export async function groupsById(ids: number[]) {
  if (!ids.length) return [] as Group[];
  return must(await db().from("group_directory").select("*").in("id", ids), "groups") as Group[];
}

export async function rolesFor(groupId: number) {
  return must(await db().from("group_roles").select("*").eq("group_id", groupId).order("created_at"), "roles") as GroupRole[];
}

export async function memberIds(groupId: number, limit = 24) {
  return must(
    await db().from("group_members").select("user_id").eq("group_id", groupId).order("joined_at", { ascending: false }).limit(limit),
    "members",
  ).map((r: { user_id: string }) => r.user_id) as string[];
}

export async function profilesById(ids: string[]) {
  const unique = [...new Set(ids)].filter(Boolean);
  if (!unique.length) return new Map<string, Profile>();
  const rows = must(await db().from("profiles").select("*").in("id", unique), "profiles") as Profile[];
  return new Map(rows.map((p) => [p.id, p]));
}

export async function profileByUsername(username: string) {
  return must(await db().from("profiles").select("*").eq("username", username).maybeSingle(), "profile") as Profile | null;
}

export async function event(id: number) {
  return must(await db().from("event_feed").select("*").eq("id", id).maybeSingle(), "event") as EventRow | null;
}

export async function series(id: number) {
  return must(await db().from("event_series").select("*").eq("id", id).maybeSingle(), "series") as Series | null;
}

export async function seriesForGroup(groupId: number) {
  return must(await db().from("event_series").select("*").eq("group_id", groupId).order("created_at"), "series") as Series[];
}

export async function rsvpsFor(eventId: number) {
  return must(await db().from("rsvps").select("*").eq("event_id", eventId).order("created_at"), "rsvps") as {
    user_id: string; status: "going" | "maybe"; created_at: string;
  }[];
}

export type TagCount = { tag: string; groups: number; upcoming_events: number; topics: number; followers: number };

export async function tagDirectory(): Promise<TagCount[]> {
  const [counts, follows] = await Promise.all([
    db().from("tag_counts").select("*"),
    db().rpc("tag_follower_counts"),
  ]);
  const fm = new Map(((follows.data ?? []) as { tag: string; followers: number }[]).map((f) => [f.tag, Number(f.followers)]));
  return (must(counts, "tag counts") as Omit<TagCount, "followers">[])
    .map((c) => ({ ...c, followers: fm.get(c.tag) ?? 0 }))
    .sort((a, b) => b.groups + b.upcoming_events + b.topics - (a.groups + a.upcoming_events + a.topics));
}

export async function taggedGroups(tag: string) {
  return must(await db().from("group_directory").select("*").contains("tags", [tag]).order("member_count", { ascending: false }), "tagged groups") as Group[];
}

export async function taggedEvents(tag: string, limit = 50) {
  return must(
    await db().from("event_feed").select("*").contains("tags", [tag]).gte("ends_at", new Date().toISOString())
      .eq("canceled", false).order("starts_at").limit(limit),
    "tagged events",
  ) as EventRow[];
}

export async function taggedTopics(tag: string, limit = 30) {
  return must(await db().from("topic_feed").select("*").contains("tags", [tag]).order("hot", { ascending: false }).limit(limit), "tagged topics") as Topic[];
}
