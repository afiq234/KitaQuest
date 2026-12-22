/**
 * Data shapes returned by the HTTP API (/api/*).
 * The web client keeps its own copy of this contract (web/src/infrastructure/api/contract.ts),
 * so server and client can evolve and deploy independently.
 */
import type { Progress, Rank } from "./progression";
import type {
  Difficulty,
  MoneyAmount,
  QuestCategory,
  QuestRewards,
  QuestStatus,
} from "./quest";
import type { VoteDirection } from "./interactions";

export interface AuthorDTO {
  pubkey: string;
  name: string;
  picture?: string;
  level: number;
  rank: Rank;
  reputation: number;
}

export interface TavernDTO {
  address: string;
  slug: string;
  name: string;
  description: string;
  emoji: string;
  image?: string;
  questCount: number;
  openQuestCount: number;
}

export type TavernRefDTO = Pick<TavernDTO, "address" | "slug" | "name" | "emoji">;

export interface QuestCardDTO {
  /** quest event id (latest version) */
  id: string;
  address: string;
  pubkey: string;
  dTag: string;
  author: AuthorDTO;
  tavern: TavernRefDTO | null;
  title: string;
  description: string;
  category: QuestCategory;
  difficulty: Difficulty;
  rewards: QuestRewards;
  location?: string;
  deadline?: number;
  /** first publication time */
  createdAt: number;
  /** latest update time */
  updatedAt: number;
  status: QuestStatus;
  assignee?: AuthorDTO;
  score: number;
  upvotes: number;
  downvotes: number;
  /** the viewer's current vote (when ?viewer=<pubkey> is passed) */
  myVote?: { direction: VoteDirection; eventId: string };
  /** whether the viewer already applied (when ?viewer=<pubkey> is passed) */
  viewerApplied?: boolean;
  commentCount: number;
  applicantCount: number;
  /** moderation state — only included for the quest giver and admins */
  moderation?: ModerationDTO;
}

export interface ApplicationDTO {
  id: string;
  author: AuthorDTO;
  message: string;
  createdAt: number;
}

export interface SubmissionDTO {
  id: string;
  author: AuthorDTO;
  note: string;
  image?: string;
  createdAt: number;
}

export interface CompletionDTO {
  id: string;
  adventurer: AuthorDTO;
  rewards: QuestRewards;
  rating: number;
  review: string;
  createdAt: number;
}

export interface CommentDTO {
  id: string;
  author: AuthorDTO;
  content: string;
  parentId?: string;
  createdAt: number;
}

export interface QuestDetailDTO extends QuestCardDTO {
  applications: ApplicationDTO[];
  submission?: SubmissionDTO;
  completion?: CompletionDTO;
  comments: CommentDTO[];
}

export interface CompletedQuestDTO {
  questAddress: string;
  questTitle: string;
  xp: number;
  rep: number;
  money?: MoneyAmount;
  rating: number;
  completedAt: number;
}

export interface AdventurerDTO {
  pubkey: string;
  name: string;
  about?: string;
  picture?: string;
  progress: Progress;
  reputation: number;
  /** real-world rewards earned, summed per currency */
  earnings: MoneyAmount[];
  questsCompleted: number;
  questsPosted: number;
  questsInProgress: number;
  averageRating: number | null;
  recentCompletions: CompletedQuestDTO[];
}

export type ActivityType =
  | "quest_posted"
  | "quest_applied"
  | "quest_assigned"
  | "quest_submitted"
  | "quest_completed"
  | "comment";

export interface ActivityDTO {
  id: string;
  type: ActivityType;
  actor: AuthorDTO;
  questAddress: string;
  questTitle: string;
  /** XP involved, for quest_completed */
  xp?: number;
  at: number;
}

export type QuestSort = "hot" | "new" | "top" | "rewards";
export type QuestStatusFilter = "open" | "active" | "all";

export interface QuestListQuery {
  tavern?: string;
  sort?: QuestSort;
  status?: QuestStatusFilter;
  search?: string;
  author?: string;
  assignee?: string;
  viewer?: string;
  limit?: number;
}

export interface PublishResultDTO {
  ok: boolean;
  eventId: string;
  message: string;
}

export interface ApiErrorDTO {
  error: string;
}

/* ---------------- accounts ---------------- */

export type AccountRoleDTO = "user" | "admin";

export interface AccountDTO {
  id: string;
  username: string;
  displayName: string;
  role: AccountRoleDTO;
  pubkey: string;
  createdAt: number;
}

export interface AuthResultDTO {
  token: string;
  expiresAt: number;
  account: AccountDTO;
}

/* ---------------- moderation ---------------- */

export type ModerationStatusDTO = "pending" | "approved" | "rejected";

export interface ModerationDTO {
  status: ModerationStatusDTO;
  flags: string[];
  reason?: string;
  reviewedBy?: string;
  reviewedAt?: number;
}

export interface ModerationItemDTO {
  quest: QuestCardDTO;
  moderation: ModerationDTO;
}

export interface CommandResultDTO {
  ok: true;
  eventId: string;
}
