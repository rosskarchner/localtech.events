# localtech.events: a hometown tech hub, built on the new AWS Amplify

*Category: #daily-life-enhancement*

## What I built

**localtech.events** is a community hub for one city's tech scene. Think of it as part Meetup and part Hacker News. Each
deployment serves one place; the demo runs at **[dc.localtech.events](https://dc.localtech.events)** for Washington, DC
(filled with clearly labeled fake data).

Anyone can start a **group**. The creator invites **managers**, who have to accept before they can edit the group,
schedule events and moderate the forum. Groups post **one-off and recurring events** (every Tuesday, every other Thursday,
"the second Tuesday of the month"), and people **RSVP** to individual dates. Every group, and the whole site, publishes an
**iCal feed**. Alongside the calendar is a **Hacker News-style forum** with link and text posts, threaded comments,
upvotes and "hot", "new" and "active" rankings. Group forums sit alongside a site-wide Town Square.

Groups, events and discussions carry **topic tags**, and you can **follow tags**. Signed out, the front page shows
everything coming up in the next two weeks and what people are talking about. Signed in, it shows only events and
discussions from your groups and the tags you follow.

## Why it matters

Finding out what's happening in a local tech community is harder than it should be. Events are spread across platforms
that charge organizers, newsletters that go stale, and Slack workspaces you have to know about already. The conversation
that makes a community feel like one, such as "who's hiring?", "what did you think of last night's talk?", or "anyone want
to co-organize?", happens somewhere else again.

A single, local, open-source hub that a community can run cheaply fixes the everyday problem: *what's on this week, and
who are the people I'd like to meet?*

## How it's built

- **Next.js 16** hosted on **AWS Amplify (the new Gen 3)**: one `aws amplifygen3 deploy` builds the site and provisions
  the backend.
- **Amplify's managed PostgreSQL**, with built-in email/password sign-in and a PostgREST-style **Data API**.
- **Row-level security as the authorization layer.** Rules such as "only a group's managers can schedule its events",
  "only the invitee can accept an invitation", and "you can only vote once, and only as yourself" are Postgres policies in
  versioned migrations. The browser talks to the Data API as the signed-in user, and the database enforces the rules. A
  script signs up two throwaway users and checks 37 of these rules against every environment.
- **Triggers** keep vote scores and comment counts consistent, and they make a group's creator its first manager.
- **Recurring events** are stored as an RFC 5545 RRULE plus the next 120 days of concrete dates, expanded in the city's
  time zone so a 7pm meetup stays at 7pm across daylight saving changes. A daily GitHub Actions job tops up the dates.
- **Route 53** holds the `localtech.events` zone; `aws amplifygen3 domain add dc.localtech.events` created the records and
  the certificate.

## The "aha" moment

I expected to write an API layer, with route handlers that check permissions and then query the database. Instead, putting
authorization into **row-level security policies** meant the client could call the database directly and still be safe,
and whole categories of endpoint code disappeared. The invitation flow is a good example. A manager inserts a row (the
policy checks that they manage the group). The invitee updates its status (the policy only lets them change their own
pending invitation to accepted or declined). A trigger then grants the role. That's three small SQL statements and no
custom API.

## A tip that helped

Test your policies **as real users**, not as the database admin. SQL consoles connect as a role that bypasses RLS, so a
query that "works" there proves nothing. Sign up two test users and a signed-out client through the Data API, and assert
what each one can and cannot do.

## What I learned / would do differently

- **Check what your dependencies drag in.** My first preview deploy returned 500s on every page that rendered Markdown.
  The HTML sanitizer depended on `postcss`, which the server bundle couldn't load. A small `marked` renderer that escapes
  raw HTML and allowlists link schemes was simpler and smaller.
- **Bulk inserts and defaults don't mix.** PostgREST sends `null` for any column that only *some* rows in a batch include,
  which bypasses the column default. Give every row the same keys.
- Next time I'd build tag following and the personalized front page in from the start. I added them halfway through,
  and they changed how I thought about the front page.

## What it costs to run

The demo runs on the **Amplify free plan**, which covers hosting, the managed Postgres backend, sign-in and the managed
firewall. The only other cost is the existing Route 53 hosted zone at **$0.50/month**. The daily maintenance job uses a few
seconds of free GitHub Actions time. Running another city costs the same: one more Amplify app and a DNS record.
