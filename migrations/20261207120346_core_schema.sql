-- core schema: profiles, groups, roles, invitations, membership, events, RSVPs, forum, votes.
-- Every table: RLS on, explicit grants, one policy per operation.
-- Role/score bookkeeping happens in SECURITY DEFINER helpers and triggers in the `private`
-- schema, which the Data API does not serve.

create schema if not exists private;
grant usage on schema private to anon, authenticated;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id           text primary key default auth.uid() references auth."user"(id) on delete cascade,
  username     text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null check (char_length(display_name) between 1 and 80),
  bio          text check (char_length(bio) <= 1000),
  created_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles_read_all" on public.profiles for select to anon, authenticated using (true);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;

-- ---------------------------------------------------------------- groups
create table public.groups (
  id          bigint generated always as identity primary key,
  slug        text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$'),
  name        text not null check (char_length(name) between 3 and 80),
  tagline     text check (char_length(tagline) <= 160),
  description text check (char_length(description) <= 10000),
  website     text check (website is null or website ~ '^https?://'),
  created_by  text not null default auth.uid() references auth."user"(id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index groups_created_by_idx on public.groups (created_by);

create table public.group_roles (
  group_id   bigint not null references public.groups(id) on delete cascade,
  user_id    text not null references auth."user"(id) on delete cascade,
  role       text not null check (role in ('creator', 'manager')),
  invited_by text references auth."user"(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_roles_user_idx on public.group_roles (user_id);

-- helpers used by policies (definer, so they can read group_roles regardless of caller)
create function private.is_group_manager(gid bigint) returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.group_roles r where r.group_id = gid and r.user_id = (select auth.uid())) $$;
create function private.is_group_creator(gid bigint) returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (select 1 from public.group_roles r where r.group_id = gid and r.user_id = (select auth.uid()) and r.role = 'creator') $$;
revoke execute on function private.is_group_manager(bigint), private.is_group_creator(bigint) from public;
grant execute on function private.is_group_manager(bigint), private.is_group_creator(bigint) to authenticated;

alter table public.groups enable row level security;
create policy "groups_read_all" on public.groups for select to anon, authenticated using (true);
create policy "groups_insert_self" on public.groups for insert to authenticated with check (created_by = (select auth.uid()));
create policy "groups_update_managers" on public.groups for update to authenticated
  using (private.is_group_manager(id)) with check (private.is_group_manager(id));
create policy "groups_delete_creator" on public.groups for delete to authenticated using (private.is_group_creator(id));
grant select on public.groups to anon, authenticated;
grant insert, update, delete on public.groups to authenticated;

alter table public.group_roles enable row level security;
create policy "group_roles_read_all" on public.group_roles for select to anon, authenticated using (true);
-- a manager may step down; the creator may remove managers. Inserts only happen via triggers.
create policy "group_roles_delete" on public.group_roles for delete to authenticated
  using (role = 'manager' and (user_id = (select auth.uid()) or private.is_group_creator(group_id)));
grant select on public.group_roles to anon, authenticated;
grant delete on public.group_roles to authenticated;

-- ---------------------------------------------------------------- membership
create table public.group_members (
  group_id  bigint not null references public.groups(id) on delete cascade,
  user_id   text not null default auth.uid() references auth."user"(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_user_idx on public.group_members (user_id);
alter table public.group_members enable row level security;
create policy "members_read_all" on public.group_members for select to anon, authenticated using (true);
create policy "members_insert_self" on public.group_members for insert to authenticated with check (user_id = (select auth.uid()));
create policy "members_delete_self" on public.group_members for delete to authenticated using (user_id = (select auth.uid()));
grant select on public.group_members to anon, authenticated;
grant insert, delete on public.group_members to authenticated;

-- creating a group makes its creator the 'creator' role and a member
create function private.on_group_created() returns trigger
  language plpgsql security definer set search_path = ''
  as $$
begin
  insert into public.group_roles (group_id, user_id, role) values (new.id, new.created_by, 'creator')
    on conflict do nothing;
  insert into public.group_members (group_id, user_id) values (new.id, new.created_by)
    on conflict do nothing;
  return new;
end $$;
create trigger group_created after insert on public.groups
  for each row execute function private.on_group_created();

-- ---------------------------------------------------------------- manager invitations
create table public.manager_invitations (
  id           bigint generated always as identity primary key,
  group_id     bigint not null references public.groups(id) on delete cascade,
  invitee_id   text not null references auth."user"(id) on delete cascade,
  invited_by   text not null default auth.uid() references auth."user"(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at   timestamptz not null default now(),
  responded_at timestamptz
);
create unique index manager_invitations_one_pending on public.manager_invitations (group_id, invitee_id) where status = 'pending';
create index manager_invitations_invitee_idx on public.manager_invitations (invitee_id);
alter table public.manager_invitations enable row level security;
create policy "invitations_read" on public.manager_invitations for select to authenticated
  using (invitee_id = (select auth.uid()) or private.is_group_manager(group_id));
create policy "invitations_insert_managers" on public.manager_invitations for insert to authenticated
  with check (invited_by = (select auth.uid()) and status = 'pending' and private.is_group_manager(group_id));
create policy "invitations_respond" on public.manager_invitations for update to authenticated
  using (invitee_id = (select auth.uid()) and status = 'pending')
  with check (invitee_id = (select auth.uid()) and status in ('accepted', 'declined'));
create policy "invitations_revoke" on public.manager_invitations for delete to authenticated
  using (status = 'pending' and private.is_group_manager(group_id));
grant select, insert, update, delete on public.manager_invitations to authenticated;

create function private.on_invitation_answered() returns trigger
  language plpgsql security definer set search_path = ''
  as $$
begin
  if new.status = 'accepted' and old.status = 'pending' then
    insert into public.group_roles (group_id, user_id, role, invited_by)
      values (new.group_id, new.invitee_id, 'manager', new.invited_by)
      on conflict do nothing;
    insert into public.group_members (group_id, user_id) values (new.group_id, new.invitee_id)
      on conflict do nothing;
  end if;
  return new;
end $$;
create function private.stamp_invitation() returns trigger
  language plpgsql set search_path = ''
  as $$ begin new.responded_at := now(); return new; end $$;
create trigger invitation_stamp before update on public.manager_invitations
  for each row execute function private.stamp_invitation();
create trigger invitation_answered after update on public.manager_invitations
  for each row execute function private.on_invitation_answered();

-- ---------------------------------------------------------------- events
create table public.event_series (
  id               bigint generated always as identity primary key,
  group_id         bigint not null references public.groups(id) on delete cascade,
  title            text not null check (char_length(title) between 3 and 140),
  description      text check (char_length(description) <= 10000),
  venue_name       text,
  address          text,
  online_url       text check (online_url is null or online_url ~ '^https?://'),
  rrule            text not null,              -- RFC 5545 RRULE (without DTSTART)
  first_starts_at  timestamptz not null,       -- DTSTART of the series
  duration_minutes integer not null default 120 check (duration_minutes between 15 and 1440),
  timezone         text not null default 'America/New_York',
  until            timestamptz,
  created_by       text not null default auth.uid() references auth."user"(id) on delete cascade,
  created_at       timestamptz not null default now()
);
create index event_series_group_idx on public.event_series (group_id);

create table public.events (
  id          bigint generated always as identity primary key,
  group_id    bigint not null references public.groups(id) on delete cascade,
  series_id   bigint references public.event_series(id) on delete cascade,
  title       text not null check (char_length(title) between 3 and 140),
  description text check (char_length(description) <= 10000),
  venue_name  text,
  address     text,
  online_url  text check (online_url is null or online_url ~ '^https?://'),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  canceled    boolean not null default false,
  created_by  text not null default auth.uid() references auth."user"(id) on delete cascade,
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at),
  unique (series_id, starts_at)
);
create index events_group_starts_idx on public.events (group_id, starts_at);
create index events_starts_idx on public.events (starts_at);
create index events_series_idx on public.events (series_id);

alter table public.event_series enable row level security;
create policy "series_read_all" on public.event_series for select to anon, authenticated using (true);
create policy "series_insert_managers" on public.event_series for insert to authenticated
  with check (created_by = (select auth.uid()) and private.is_group_manager(group_id));
create policy "series_update_managers" on public.event_series for update to authenticated
  using (private.is_group_manager(group_id)) with check (private.is_group_manager(group_id));
create policy "series_delete_managers" on public.event_series for delete to authenticated using (private.is_group_manager(group_id));
grant select on public.event_series to anon, authenticated;
grant insert, update, delete on public.event_series to authenticated;

alter table public.events enable row level security;
create policy "events_read_all" on public.events for select to anon, authenticated using (true);
create policy "events_insert_managers" on public.events for insert to authenticated
  with check (created_by = (select auth.uid()) and private.is_group_manager(group_id));
create policy "events_update_managers" on public.events for update to authenticated
  using (private.is_group_manager(group_id)) with check (private.is_group_manager(group_id));
create policy "events_delete_managers" on public.events for delete to authenticated using (private.is_group_manager(group_id));
grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;

create table public.rsvps (
  event_id   bigint not null references public.events(id) on delete cascade,
  user_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  status     text not null default 'going' check (status in ('going', 'maybe')),
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
create index rsvps_user_idx on public.rsvps (user_id);
alter table public.rsvps enable row level security;
create policy "rsvps_read_all" on public.rsvps for select to anon, authenticated using (true);
create policy "rsvps_insert_own" on public.rsvps for insert to authenticated with check (user_id = (select auth.uid()));
create policy "rsvps_update_own" on public.rsvps for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "rsvps_delete_own" on public.rsvps for delete to authenticated using (user_id = (select auth.uid()));
grant select on public.rsvps to anon, authenticated;
grant insert, update, delete on public.rsvps to authenticated;

-- ---------------------------------------------------------------- forum
create table public.topics (
  id               bigint generated always as identity primary key,
  group_id         bigint references public.groups(id) on delete cascade,  -- null: site-wide "Town Square"
  author_id        text not null default auth.uid() references auth."user"(id) on delete cascade,
  title            text not null check (char_length(title) between 3 and 200),
  url              text check (url is null or url ~ '^https?://'),
  body             text check (char_length(body) <= 20000),
  score            integer not null default 1,
  comment_count    integer not null default 0,
  last_activity_at timestamptz not null default now(),
  created_at       timestamptz not null default now()
);
create index topics_group_idx on public.topics (group_id, created_at desc);
create index topics_created_idx on public.topics (created_at desc);
create index topics_activity_idx on public.topics (last_activity_at desc);
create index topics_author_idx on public.topics (author_id);

create table public.comments (
  id         bigint generated always as identity primary key,
  topic_id   bigint not null references public.topics(id) on delete cascade,
  parent_id  bigint references public.comments(id) on delete cascade,
  author_id  text not null default auth.uid() references auth."user"(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 10000),
  score      integer not null default 1,
  created_at timestamptz not null default now()
);
create index comments_topic_idx on public.comments (topic_id, created_at);
create index comments_parent_idx on public.comments (parent_id);
create index comments_author_idx on public.comments (author_id);

create function private.topic_group(tid bigint) returns bigint
  language sql stable security definer set search_path = ''
  as $$ select group_id from public.topics where id = tid $$;
revoke execute on function private.topic_group(bigint) from public;
grant execute on function private.topic_group(bigint) to authenticated;

alter table public.topics enable row level security;
create policy "topics_read_all" on public.topics for select to anon, authenticated using (true);
create policy "topics_insert_own" on public.topics for insert to authenticated with check (author_id = (select auth.uid()));
create policy "topics_update_own" on public.topics for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "topics_delete_own_or_mod" on public.topics for delete to authenticated
  using (author_id = (select auth.uid()) or (group_id is not null and private.is_group_manager(group_id)));
grant select on public.topics to anon, authenticated;
grant insert, delete on public.topics to authenticated;
grant update (title, url, body) on public.topics to authenticated;

alter table public.comments enable row level security;
create policy "comments_read_all" on public.comments for select to anon, authenticated using (true);
create policy "comments_insert_own" on public.comments for insert to authenticated with check (author_id = (select auth.uid()));
create policy "comments_update_own" on public.comments for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "comments_delete_own_or_mod" on public.comments for delete to authenticated
  using (author_id = (select auth.uid()) or coalesce(private.is_group_manager(private.topic_group(topic_id)), false));
grant select on public.comments to anon, authenticated;
grant insert, delete on public.comments to authenticated;
grant update (body) on public.comments to authenticated;

create table public.topic_votes (
  topic_id   bigint not null references public.topics(id) on delete cascade,
  user_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (topic_id, user_id)
);
create index topic_votes_user_idx on public.topic_votes (user_id);
create table public.comment_votes (
  comment_id bigint not null references public.comments(id) on delete cascade,
  user_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
create index comment_votes_user_idx on public.comment_votes (user_id);

alter table public.topic_votes enable row level security;
create policy "topic_votes_read_own" on public.topic_votes for select to authenticated using (user_id = (select auth.uid()));
create policy "topic_votes_insert_own" on public.topic_votes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "topic_votes_delete_own" on public.topic_votes for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, delete on public.topic_votes to authenticated;

alter table public.comment_votes enable row level security;
create policy "comment_votes_read_own" on public.comment_votes for select to authenticated using (user_id = (select auth.uid()));
create policy "comment_votes_insert_own" on public.comment_votes for insert to authenticated with check (user_id = (select auth.uid()));
create policy "comment_votes_delete_own" on public.comment_votes for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, delete on public.comment_votes to authenticated;

-- counters (definer: voters/commenters cannot update others' rows directly)
create function private.on_topic_vote() returns trigger
  language plpgsql security definer set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    update public.topics set score = score + 1 where id = new.topic_id;
  else
    update public.topics set score = score - 1 where id = old.topic_id;
  end if;
  return null;
end $$;
create trigger topic_vote_count after insert or delete on public.topic_votes
  for each row execute function private.on_topic_vote();

create function private.on_comment_vote() returns trigger
  language plpgsql security definer set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    update public.comments set score = score + 1 where id = new.comment_id;
  else
    update public.comments set score = score - 1 where id = old.comment_id;
  end if;
  return null;
end $$;
create trigger comment_vote_count after insert or delete on public.comment_votes
  for each row execute function private.on_comment_vote();

create function private.on_comment_change() returns trigger
  language plpgsql security definer set search_path = ''
  as $$
begin
  if tg_op = 'INSERT' then
    update public.topics
      set comment_count = comment_count + 1,
          last_activity_at = greatest(last_activity_at, new.created_at)
      where id = new.topic_id;
  else
    update public.topics set comment_count = greatest(comment_count - 1, 0) where id = old.topic_id;
  end if;
  return null;
end $$;
create trigger comment_count after insert or delete on public.comments
  for each row execute function private.on_comment_change();

-- ---------------------------------------------------------------- feeds (views respect callers' RLS)
create view public.topic_feed with (security_invoker = true) as
  select t.id, t.group_id, t.author_id, t.title, t.url, t.body, t.score, t.comment_count,
         t.last_activity_at, t.created_at,
         g.slug as group_slug, g.name as group_name,
         p.username as author_username, p.display_name as author_name,
         (t.score - 1 + t.comment_count * 0.5)
           / power(extract(epoch from (now() - t.created_at)) / 3600.0 + 2, 1.8) as hot
  from public.topics t
  left join public.groups g on g.id = t.group_id
  left join public.profiles p on p.id = t.author_id;
grant select on public.topic_feed to anon, authenticated;

create view public.event_feed with (security_invoker = true) as
  select e.id, e.group_id, e.series_id, e.title, e.description, e.venue_name, e.address, e.online_url,
         e.starts_at, e.ends_at, e.canceled, e.created_at,
         g.slug as group_slug, g.name as group_name,
         (select count(*) from public.rsvps r where r.event_id = e.id and r.status = 'going')::int as going_count
  from public.events e
  join public.groups g on g.id = e.group_id;
grant select on public.event_feed to anon, authenticated;

create view public.group_directory with (security_invoker = true) as
  select g.id, g.slug, g.name, g.tagline, g.description, g.website, g.created_by, g.created_at,
         (select count(*) from public.group_members m where m.group_id = g.id)::int as member_count,
         (select count(*) from public.events e where e.group_id = g.id and e.starts_at > now() and not e.canceled)::int as upcoming_count,
         (select min(e.starts_at) from public.events e where e.group_id = g.id and e.starts_at > now() and not e.canceled) as next_event_at
  from public.groups g;
grant select on public.group_directory to anon, authenticated;
