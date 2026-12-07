/**
 * Exercises the row-level security policies as real users through the Data API: two signed-in users
 * (A and B) and a signed-out visitor. Creates two throwaway users and deletes them (and their rows) at the end.
 * Run only against the local stack or a preview deployment.
 *
 *   AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local npx tsx scripts/check-policies.ts
 */
import { randomBytes } from "node:crypto";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { createServerAdmin } from "@aws-amplifygen3/auth-js/server";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

const url = process.env.AMPLIFY_BACKEND_URL!;
const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!;
const password = randomBytes(18).toString("base64url");
const admin = createServerAdmin({ baseUrl: `${url}/auth`, awsCredentialsProvider: fromNodeProviderChain() } as Parameters<typeof createServerAdmin>[0]);
let failures = 0;
const ok = (cond: boolean, msg: string) => { console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`); if (!cond) failures++; };

async function user(tag: string) {
  const c = createClient(url, key);
  const email = `policy-check-${tag}-${Date.now()}@example.com`;
  const s = await c.auth.signUp.email({ email, password, name: tag });
  if (s.error) throw new Error(s.error.message);
  if (!s.data?.session) { const r = await c.auth.signIn.email({ email, password }); if (r.error) throw new Error(r.error.message); }
  const { data } = await c.auth.getSession();
  const id = data!.session!.user.id;
  const p = await c.from("profiles").insert({ id, username: `pc_${tag}_${Date.now() % 1e7}`, display_name: tag });
  if (p.error) throw new Error(p.error.message);
  return { c, id, email };
}

async function main() {
  const anon = createClient(url, key);
  const A = await user("a");
  const B = await user("b");
  const slug = `policy-check-${Date.now()}`;
  try {
    // group creation + creator role via trigger
    const g = await A.c.from("groups").insert({ slug, name: "Policy Check Group" }).select("id").single();
    ok(!g.error, "A can create a group");
    const gid = (g.data as { id: number }).id;
    const roles = await anon.from("group_roles").select("*").eq("group_id", gid);
    ok(roles.data?.length === 1 && roles.data[0].role === "creator" && roles.data[0].user_id === A.id, "trigger made A the creator");

    ok((await B.c.from("groups").update({ name: "Hijacked" }).eq("id", gid).select()).data?.length === 0, "B cannot edit A's group");
    ok(!!(await B.c.from("groups").insert({ slug: slug + "-x", name: "Spoof", created_by: A.id })).error, "B cannot create a group as A");
    ok(!!(await B.c.from("group_roles").insert({ group_id: gid, user_id: B.id, role: "manager" })).error, "B cannot grant itself a role");

    const ev = { group_id: gid, title: "Policy test event", starts_at: new Date(Date.now() + 86400000).toISOString(), ends_at: new Date(Date.now() + 90000000).toISOString() };
    ok(!!(await B.c.from("events").insert(ev)).error, "non-manager B cannot create events");
    ok(!!(await B.c.from("manager_invitations").insert({ group_id: gid, invitee_id: B.id })).error, "non-manager B cannot invite (itself)");

    const inv = await A.c.from("manager_invitations").insert({ group_id: gid, invitee_id: B.id }).select("id").single();
    ok(!inv.error, "creator A can invite B");
    const invId = (inv.data as { id: number }).id;
    ok(!(await anon.from("manager_invitations").select("*").eq("id", invId)).data?.length, "signed-out visitors can't see invitations");
    ok((await A.c.from("manager_invitations").update({ status: "accepted" }).eq("id", invId).select()).data?.length === 0, "A cannot accept on B's behalf");
    ok((await B.c.from("manager_invitations").update({ status: "accepted" }).eq("id", invId).select()).data?.length === 1, "B can accept its own invitation");
    const rolesAfter = await anon.from("group_roles").select("*").eq("group_id", gid).eq("user_id", B.id);
    ok(rolesAfter.data?.[0]?.role === "manager", "accepting made B a manager");

    const e = await B.c.from("events").insert(ev).select("id").single();
    ok(!e.error, "manager B can now create events");
    const eid = (e.data as { id: number }).id;
    ok((await B.c.from("group_roles").delete().eq("group_id", gid).eq("user_id", A.id).select()).data?.length === 0, "manager B cannot remove the creator");

    // RSVPs
    ok(!(await A.c.from("rsvps").insert({ event_id: eid })).error, "A can RSVP");
    ok(!!(await B.c.from("rsvps").insert({ event_id: eid, user_id: A.id, status: "maybe" })).error, "B cannot RSVP as A");
    ok((await B.c.from("rsvps").delete().eq("event_id", eid).eq("user_id", A.id).select()).data?.length === 0, "B cannot delete A's RSVP");

    // forum
    const t = await A.c.from("topics").insert({ title: "Policy check topic", body: "hello", group_id: gid }).select("id").single();
    ok(!t.error, "A can post a topic");
    const tid = (t.data as { id: number }).id;
    ok((await B.c.from("topics").update({ title: "edited by B" }).eq("id", tid).select()).data?.length === 0, "B cannot edit A's topic");
    ok(!!(await A.c.from("topics").update({ score: 9999 }).eq("id", tid)).error, "A cannot set its own score");
    ok(!(await B.c.from("topic_votes").insert({ topic_id: tid })).error, "B can upvote");
    ok(!!(await B.c.from("topic_votes").insert({ topic_id: tid })).error, "B cannot upvote twice");
    ok(!!(await B.c.from("topic_votes").insert({ topic_id: tid, user_id: A.id })).error, "B cannot vote as A");
    const score = (await anon.from("topics").select("score").eq("id", tid).single()).data as { score: number };
    ok(score.score === 2, `score counted by trigger (got ${score.score})`);
    ok((await A.c.from("topic_votes").select("*").eq("topic_id", tid)).data?.length === 0, "votes are private to the voter");
    const c = await A.c.from("comments").insert({ topic_id: tid, body: "a comment" }).select("id").single();
    ok(!c.error, "A can comment");
    ok((await B.c.from("comments").delete().eq("id", (c.data as { id: number }).id).select()).data?.length === 1, "manager B can moderate comments in its group");

    // tags + follows
    ok(!(await A.c.from("tag_follows").insert({ tag: "policy-check" })).error, "A can follow a tag");
    ok(!!(await B.c.from("tag_follows").insert({ tag: "policy-check-b", user_id: A.id })).error, "B cannot follow on A's behalf");
    ok(!(await B.c.from("tag_follows").select("*").eq("user_id", A.id)).data?.length, "follows are private");
    const fc = await anon.rpc("tag_follower_counts");
    ok(((fc.data ?? []) as { tag: string; followers: number }[]).some((r) => r.tag === "policy-check" && Number(r.followers) === 1), "public follower counts");
    ok(!!(await A.c.from("topics").insert({ title: "bad tags", body: "x", tags: ["Not A Slug!"] })).error, "invalid tags are rejected");
    await A.c.from("topics").update({ tags: ["policy-check"] }).eq("id", tid);
    const personal = await A.c.from("topic_feed").select("id").or(`group_id.in.(${gid}),tags.ov.{policy-check}`);
    ok(!!personal.data?.some((r: { id: number }) => r.id === tid), "personal feed filter (groups OR followed tags) works");

    // signed-out
    ok((await anon.from("topic_feed").select("id").limit(1)).data !== null, "signed-out visitors can read topics");
    ok(!!(await anon.from("topics").insert({ title: "anon post", body: "x" })).error, "signed-out visitors cannot post");

    // step down
    ok((await B.c.from("group_roles").delete().eq("group_id", gid).eq("user_id", B.id).select()).data?.length === 1, "manager B can step down");
    ok((await A.c.from("groups").delete().eq("id", gid).select()).data?.length === 1, "creator A can delete the group");
  } finally {
    for (const u of [A, B]) {
      const r = await admin.deleteUser({ userId: u.id });
      console.log(`cleanup: deleted ${u.email}${r.error ? ` (error: ${r.error.message})` : ""}`);
    }
  }
  console.log(failures ? `${failures} FAILED` : "all policy checks passed");
  process.exit(failures ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
