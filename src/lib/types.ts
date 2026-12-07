export type Profile = {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  created_at: string;
};

export type Group = {
  id: number;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  website: string | null;
  created_by: string;
  created_at: string;
  member_count?: number;
  upcoming_count?: number;
  next_event_at?: string | null;
  tags: string[];
};

export type GroupRole = {
  group_id: number;
  user_id: string;
  role: "creator" | "manager";
  invited_by: string | null;
  created_at: string;
};

export type EventRow = {
  id: number;
  group_id: number;
  series_id: number | null;
  title: string;
  description: string | null;
  venue_name: string | null;
  address: string | null;
  online_url: string | null;
  starts_at: string;
  ends_at: string;
  canceled: boolean;
  created_at: string;
  group_slug: string;
  group_name: string;
  going_count: number;
  tags: string[];
};

export type Series = {
  id: number;
  group_id: number;
  title: string;
  description: string | null;
  venue_name: string | null;
  address: string | null;
  online_url: string | null;
  rrule: string;
  first_starts_at: string;
  duration_minutes: number;
  timezone: string;
  until: string | null;
  tags: string[];
};

export type Topic = {
  id: number;
  group_id: number | null;
  author_id: string;
  title: string;
  url: string | null;
  body: string | null;
  score: number;
  comment_count: number;
  last_activity_at: string;
  created_at: string;
  group_slug: string | null;
  group_name: string | null;
  author_username: string | null;
  author_name: string | null;
  hot: number;
  tags: string[];
};

export type Comment = {
  id: number;
  topic_id: number;
  parent_id: number | null;
  author_id: string;
  body: string;
  score: number;
  created_at: string;
};

export type Invitation = {
  id: number;
  group_id: number;
  invitee_id: string;
  invited_by: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
};
