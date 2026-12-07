-- Topic tags on groups, events (and series), and discussions; users can follow tags.
-- Tags are lowercase slugs stored as text[] on each row, so the existing RLS policies already
-- decide who may change them (group managers for groups/events, authors for topics).

create function private.valid_tags(t text[]) returns boolean
  language sql immutable set search_path = ''
  as $$
    select coalesce(cardinality(t), 0) <= 8
       and not exists (select 1 from unnest(t) x where x !~ '^[a-z0-9][a-z0-9-]{0,29}$')
  $$;
grant execute on function private.valid_tags(text[]) to anon, authenticated;

alter table public.groups       add column tags text[] not null default '{}' check (private.valid_tags(tags));
alter table public.event_series add column tags text[] not null default '{}' check (private.valid_tags(tags));
alter table public.events       add column tags text[] not null default '{}' check (private.valid_tags(tags));
alter table public.topics       add column tags text[] not null default '{}' check (private.valid_tags(tags));
grant update (tags) on public.topics to authenticated;

create index groups_tags_idx on public.groups using gin (tags);
create index events_tags_idx on public.events using gin (tags);
create index topics_tags_idx on public.topics using gin (tags);

-- follows: private to each user
create table public.tag_follows (
  user_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  tag        text not null check (tag ~ '^[a-z0-9][a-z0-9-]{0,29}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, tag)
);
create index tag_follows_tag_idx on public.tag_follows (tag);
alter table public.tag_follows enable row level security;
create policy "tag_follows_read_own" on public.tag_follows for select to authenticated using (user_id = (select auth.uid()));
create policy "tag_follows_insert_own" on public.tag_follows for insert to authenticated with check (user_id = (select auth.uid()));
create policy "tag_follows_delete_own" on public.tag_follows for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, delete on public.tag_follows to authenticated;

-- public follower counts without exposing who follows what
create function public.tag_follower_counts() returns table (tag text, followers bigint)
  language sql stable security definer set search_path = ''
  as $$ select f.tag, count(*) from public.tag_follows f group by f.tag $$;
revoke execute on function public.tag_follower_counts() from public;
grant execute on function public.tag_follower_counts() to anon, authenticated;

-- feeds gain a tags column (recreated: columns are added in the middle)
drop view public.topic_feed;
create view public.topic_feed with (security_invoker = true) as
  select t.id, t.group_id, t.author_id, t.title, t.url, t.body, t.score, t.comment_count,
         t.last_activity_at, t.created_at, t.tags,
         g.slug as group_slug, g.name as group_name,
         p.username as author_username, p.display_name as author_name,
         (t.score - 1 + t.comment_count * 0.5)
           / power(extract(epoch from (now() - t.created_at)) / 3600.0 + 2, 1.8) as hot
  from public.topics t
  left join public.groups g on g.id = t.group_id
  left join public.profiles p on p.id = t.author_id;
grant select on public.topic_feed to anon, authenticated;

drop view public.event_feed;
create view public.event_feed with (security_invoker = true) as
  select e.id, e.group_id, e.series_id, e.title, e.description, e.venue_name, e.address, e.online_url,
         e.starts_at, e.ends_at, e.canceled, e.created_at,
         -- an event shows its own tags plus its group's
         array(select distinct x from unnest(e.tags || g.tags) x order by x) as tags,
         g.slug as group_slug, g.name as group_name,
         (select count(*) from public.rsvps r where r.event_id = e.id and r.status = 'going')::int as going_count
  from public.events e
  join public.groups g on g.id = e.group_id;
grant select on public.event_feed to anon, authenticated;

drop view public.group_directory;
create view public.group_directory with (security_invoker = true) as
  select g.id, g.slug, g.name, g.tagline, g.description, g.website, g.created_by, g.created_at, g.tags,
         (select count(*) from public.group_members m where m.group_id = g.id)::int as member_count,
         (select count(*) from public.events e where e.group_id = g.id and e.starts_at > now() and not e.canceled)::int as upcoming_count,
         (select min(e.starts_at) from public.events e where e.group_id = g.id and e.starts_at > now() and not e.canceled) as next_event_at
  from public.groups g;
grant select on public.group_directory to anon, authenticated;

-- tag directory: how much is tagged with each tag
create view public.tag_counts with (security_invoker = true) as
  select tag, sum(groups)::int as groups, sum(events)::int as upcoming_events, sum(topics)::int as topics
  from (
    select unnest(tags) as tag, 1 as groups, 0 as events, 0 as topics from public.groups
    union all
    select unnest(e.tags || g.tags), 0, 1, 0 from public.events e join public.groups g on g.id = e.group_id
      where e.starts_at > now() and not e.canceled
    union all
    select unnest(tags), 0, 0, 1 from public.topics
  ) s
  group by tag;
grant select on public.tag_counts to anon, authenticated;

-- covering indexes the linter asked for
create index event_series_created_by_idx on public.event_series (created_by);
create index events_created_by_idx on public.events (created_by);
create index group_roles_invited_by_idx on public.group_roles (invited_by);
create index manager_invitations_invited_by_idx on public.manager_invitations (invited_by);
