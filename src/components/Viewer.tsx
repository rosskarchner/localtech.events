"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { backend } from "@/lib/backend";
import type { Profile } from "@/lib/types";

type Viewer = {
  loading: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  managerOf: Set<number>;
  memberOf: Set<number>;
  followedTags: Set<string>;
  pendingInvites: number;
  refresh: () => Promise<void>;
};

const Ctx = createContext<Viewer>({
  loading: true, userId: null, email: null, profile: null,
  managerOf: new Set(), memberOf: new Set(), followedTags: new Set(), pendingInvites: 0, refresh: async () => {},
});

export function useViewer() {
  return useContext(Ctx);
}

export function ViewerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Omit<Viewer, "refresh">>({
    loading: true, userId: null, email: null, profile: null,
    managerOf: new Set(), memberOf: new Set(), followedTags: new Set(), pendingInvites: 0,
  });

  const refresh = useCallback(async () => {
    const b = backend();
    const { data } = await b.auth.getSession();
    const user = data?.session?.user;
    if (!user) {
      setState({ loading: false, userId: null, email: null, profile: null, managerOf: new Set(), memberOf: new Set(), followedTags: new Set(), pendingInvites: 0 });
      return;
    }
    const [profile, roles, members, invites, follows] = await Promise.all([
      b.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      b.from("group_roles").select("group_id").eq("user_id", user.id),
      b.from("group_members").select("group_id").eq("user_id", user.id),
      b.from("manager_invitations").select("id", { count: "exact", head: true }).eq("invitee_id", user.id).eq("status", "pending"),
      b.from("tag_follows").select("tag").eq("user_id", user.id),
    ]);
    setState({
      loading: false,
      userId: user.id,
      email: (user as { email?: string }).email ?? null,
      profile: (profile.data as Profile | null) ?? null,
      managerOf: new Set((roles.data ?? []).map((r: { group_id: number }) => r.group_id)),
      memberOf: new Set((members.data ?? []).map((r: { group_id: number }) => r.group_id)),
      followedTags: new Set((follows.data ?? []).map((r: { tag: string }) => r.tag)),
      pendingInvites: invites.count ?? 0,
    });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  return <Ctx.Provider value={{ ...state, refresh }}>{children}</Ctx.Provider>;
}

// Renders children only for managers (creator or invited manager) of the group.
export function ManagerOnly({ groupId, children }: { groupId: number; children: React.ReactNode }) {
  const v = useViewer();
  if (v.loading || !v.managerOf.has(groupId)) return null;
  return <>{children}</>;
}

export function SignedInOnly({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const v = useViewer();
  if (v.loading) return null;
  return <>{v.userId ? children : fallback}</>;
}
