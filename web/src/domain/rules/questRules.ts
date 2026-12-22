import type { Account } from "../entities/account";
import type { QuestDetail, QuestStatus, QuestSummary } from "../entities/quest";

/** How the current visitor relates to a quest. */
export type QuestRole = "guest" | "giver" | "assignee" | "applicant" | "visitor";

export function questRole(quest: QuestSummary, account: Account | null): QuestRole {
  if (!account) return "guest";
  if (quest.giver.id === account.personId) return "giver";
  if (quest.assignee?.id === account.personId) return "assignee";
  if (quest.viewerApplied) return "applicant";
  return "visitor";
}

export type QuestAction = "apply" | "assign" | "submit" | "complete" | "cancel";

/** Business rules for what the visitor may do next. Mirrors the guild node; the node has the final say. */
export function availableActions(quest: QuestDetail, account: Account | null): QuestAction[] {
  const role = questRole(quest, account);
  const live = quest.moderation === undefined || quest.moderation.status === "approved";
  const actions: QuestAction[] = [];
  switch (role) {
    case "visitor":
      if (quest.status === "open" && live) actions.push("apply");
      break;
    case "giver":
      if (quest.status === "open" && quest.applications.length > 0 && live) actions.push("assign");
      if (quest.status === "submitted") actions.push("complete");
      if (quest.status === "open" || quest.status === "assigned" || quest.status === "expired") actions.push("cancel");
      break;
    case "assignee":
      if (quest.status === "assigned") actions.push("submit");
      break;
    default:
      break;
  }
  return actions;
}

export const STATUS_LABEL: Record<QuestStatus, string> = {
  open: "Open",
  assigned: "In progress",
  submitted: "Awaiting review",
  completed: "Completed",
  cancelled: "Cancelled",
  expired: "Expired",
};

export const isFinished = (status: QuestStatus) => status === "completed" || status === "cancelled";
