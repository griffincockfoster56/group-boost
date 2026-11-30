import { router } from "expo-router";
import { api } from "./api";
import { confirm } from "./confirm";

/** Asks, leaves the group, refreshes your groups, and goes home. Returns false if cancelled. */
export async function leaveGroup(opts: { groupId: string; groupName: string; userId: string; token: string | null; isAdmin: boolean; refresh: () => Promise<void> }) {
  const note = opts.isAdmin
    ? "You're an admin. If no other admin is left, the longest-standing member takes over. You can rejoin later with an invite code."
    : "You'll stop getting notifications for this group. You can rejoin later with an invite code.";
  if (!(await confirm(`Leave ${opts.groupName}?`, note, "Leave"))) return false;
  await api(`/api/groups/${opts.groupId}/members/${opts.userId}`, { token: opts.token, method: "DELETE" });
  await opts.refresh();
  router.replace("/");
  return true;
}
