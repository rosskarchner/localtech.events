# localtech.events

**A community hub for one city's tech scene: part Meetup, part Hacker News.**

Live demo: **https://dc.localtech.events** (filled with *fake, generated data*; a banner on every page says so).

Each deployment serves one place. Local groups post one-off and recurring events, organizers invite co-organizers,
and people discuss links and ideas in group forums or the site-wide Town Square. Signed-out visitors see everything that's
coming up; signed-in users get a front page built from the groups they joined and the tags they follow.

## Features

- **Groups.** Anyone can start one. The creator invites **managers**, who must accept. Managers edit the group, schedule
  events and moderate its forum. The creator can remove managers, and a manager can step down.
- **Events.** One-off events, or **recurring series** (weekly, every other week, "2nd Tuesday", "last Thursday"). Each date
  of a series is its own row, so people RSVP to specific dates and organizers can cancel a single date.
- **RSVPs** (going or maybe), with attendee lists.
- **iCal feeds** for the whole site, for each group, and for each event.
- **Discussion forum** in the Hacker News style: link or text posts, threaded comments, upvotes, and *hot*, *new* and
  *active* rankings. Group forums are moderated by the group's managers.
- **Tags** on groups, events and discussions. **Follow tags**, and your front page shows only events and discussions from
  your groups and followed tags.
- **Front page**: upcoming events, top discussions, new topics, and recently active threads.

## Architecture

| Piece | What |
|---|---|
| Hosting | **AWS Amplify (Gen 3)**: Next.js 16 server rendering via `@aws-amplifygen3/adapter-nextjs` |
| Data | Amplify's managed **PostgreSQL 17** backend, reached through its PostgREST-compatible **Data API** |
| Auth | Amplify backend email/password sign-in |
| Authorization | **Postgres row-level security**. Every rule (who may edit a group, schedule events, accept an invitation, or moderate a forum) is a policy in [`migrations/`](migrations), and the browser talks to the Data API as the signed-in user |
| Jobs | A GitHub Actions cron calls `/api/cron/daily`, which tops up recurring-event dates using a SigV4-signed `service_role` client |
| DNS | Route 53 zone `localtech.events`; Amplify manages the certificate for `dc.localtech.events` |

Key files:

- [`migrations/`](migrations): schema, grants, RLS policies, and the triggers that keep vote scores and comment counts up to date
- [`src/app/`](src/app): pages (server components read public data as `anon`)
- [`src/components/Viewer.tsx`](src/components/Viewer.tsx): the signed-in user's state (groups, manager roles, followed tags)
- [`src/lib/recurrence.ts`](src/lib/recurrence.ts): DST-safe expansion of RRULEs in the city's time zone
- [`scripts/seed.ts`](scripts/seed.ts): generates the demo data; [`scripts/check-policies.ts`](scripts/check-policies.ts) tests every RLS rule as real users

## Run it locally

Requires Node 22.12+, the AWS CLI v2 (with `aws amplifygen3`), and Docker.

```bash
npm ci
aws amplifygen3 local run          # Postgres + auth + Data API in Docker, applies migrations, starts `next dev`
# in another terminal:
AMPLIFY_BACKEND_URL=http://localhost:3001 npx tsx scripts/seed.ts
AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local npx tsx scripts/check-policies.ts
```

## Deploy a new city

```bash
aws amplifygen3 create --name localtech-nyc
aws amplifygen3 var set SITE_NAME "NYC Tech Events" -e production
aws amplifygen3 var set SITE_CITY "New York, NY" -e production
aws amplifygen3 var set SITE_TIMEZONE America/New_York -e production
aws amplifygen3 var set SITE_URL https://nyc.localtech.events -e production
aws amplifygen3 var set DEMO_MODE false -e production
aws amplifygen3 var set CRON_SECRET "$(openssl rand -hex 24)" --secret -e production
aws amplifygen3 deploy -e production
aws amplifygen3 domain add nyc.localtech.events -e production
```

## Cost

The demo runs on the Amplify **free plan**. Hosting, the managed Postgres backend, sign-in and the managed firewall are all
included. The only other charge is the existing Route 53 hosted zone ($0.50/month). The daily GitHub Actions job uses a few
seconds of free Actions minutes.

## License

MIT
