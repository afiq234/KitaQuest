import { Badge } from "@radix-ui/themes";
import { type Difficulty, type ModerationStatus, type QuestStatus, RANK_TITLE, STATUS_LABEL } from "@/domain";

const STATUS_COLOR: Record<QuestStatus, "green" | "blue" | "amber" | "gray" | "red" | "violet"> = {
  open: "green",
  assigned: "blue",
  submitted: "amber",
  completed: "violet",
  cancelled: "gray",
  expired: "red",
};

export const StatusBadge = ({ status }: { status: QuestStatus }) => (
  <Badge color={STATUS_COLOR[status]} variant="soft">
    {STATUS_LABEL[status]}
  </Badge>
);

export const DifficultyBadge = ({ difficulty }: { difficulty: Difficulty }) => (
  <Badge color="gray" variant="surface" title={`${RANK_TITLE[difficulty]} difficulty`}>
    Rank {difficulty}
  </Badge>
);

const MODERATION: Record<ModerationStatus, { label: string; color: "amber" | "green" | "red" }> = {
  pending: { label: "Awaiting approval", color: "amber" },
  approved: { label: "Live", color: "green" },
  rejected: { label: "Rejected", color: "red" },
};

export const ModerationBadge = ({ status }: { status: ModerationStatus }) => (
  <Badge color={MODERATION[status].color} variant="solid">
    {MODERATION[status].label}
  </Badge>
);
