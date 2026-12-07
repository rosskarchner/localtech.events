import { loadGroup } from "@/lib/group";
import { profilesById, rolesFor } from "@/lib/queries";
import { GroupHeader } from "@/components/GroupHeader";
import { GroupSettings } from "@/components/GroupSettings";

export const dynamic = "force-dynamic";

export default async function Settings({ params }: PageProps<"/groups/[slug]/settings">) {
  const g = await loadGroup(params);
  const roles = await rolesFor(g.id);
  const people = await profilesById(roles.map((r) => r.user_id));
  return (
    <div>
      <GroupHeader group={g} tab="settings" />
      <GroupSettings group={g} roles={roles} people={[...people.values()].map(({ id, username, display_name }) => ({ id, username, display_name }))} />
    </div>
  );
}
