/**
 * The guild node's HTTP contract, as this client understands it.
 * This is the ONLY file that mirrors backend shapes; mappers.ts turns them into domain entities.
 * When the backend changes, update this file + mappers — nothing else.
 */
export type RankDTO = "F" | "E" | "D" | "C" | "B" | "A" | "S";
export type CurrencyDTO = "MYR" | "USD" | "SGD" | "IDR" | "SATS";
export type QuestStatusDTO = "open" | "assigned" | "submitted" | "completed" | "cancelled" | "expired";
export type ModerationStatusDTO = "pending" | "approved" | "rejected";

export interface MoneyDTO {
  amount: number;
  currency: CurrencyDTO;
}

export interface RewardsDTO {
  xp: number;
  rep: number;
  money?: MoneyDTO;
  item?: string;
}

export interface AuthorDTO {
  pubkey: string;
  name: string;
  picture?: string;
  level: number;
  rank: RankDTO;
  reputation: number;
}

export interface ActivityDTO {
  id: string;
  type: "quest_posted" | "quest_applied" | "quest_assigned" | "quest_submitted" | "quest_completed" | "comment";
  actor: AuthorDTO;
  questAddress: string;
  questTitle: string;
  xp?: number;
  at: number;
}

export interface TavernDTO {
  address: string;
  slug: string;
  name: string;
  description: string;
  emoji: string;
  questCount: number;
  openQuestCount: number;
}

export interface TavernRefDTO {
  address: string;
  slug: string;
  name: string;
  emoji: string;
}

export interface ModerationDTO {
  status: ModerationStatusDTO;
  flags: string[];
  reason?: string;
  reviewedBy?: string;
  reviewedAt?: number;
}

export interface QuestCardDTO {
  id: string;
  address: string;
  pubkey: string;
  dTag: string;
  author: AuthorDTO;
  tavern: TavernRefDTO | null;
  title: string;
  description: string;
  category: string;
  difficulty: RankDTO;
  rewards: RewardsDTO;
  location?: string;
  deadline?: number;
  createdAt: number;
  updatedAt: number;
  status: QuestStatusDTO;
  assignee?: AuthorDTO;
  score: number;
  upvotes: number;
  downvotes: number;
  myVote?: { direction: 1 | -1; eventId: string };
  viewerApplied?: boolean;
  commentCount: number;
  applicantCount: number;
  moderation?: ModerationDTO;
}

export interface QuestDetailDTO extends QuestCardDTO {
  applications: { id: string; author: AuthorDTO; message: string; createdAt: number }[];
  submission?: { id: string; author: AuthorDTO; note: string; image?: string; createdAt: number };
  completion?: { id: string; adventurer: AuthorDTO; rewards: RewardsDTO; rating: number; review: string; createdAt: number };
  comments: { id: string; author: AuthorDTO; content: string; parentId?: string; createdAt: number }[];
}

export interface QuestDraftDTO {
  title: string;
  description: string;
  category: string;
  difficulty: RankDTO;
  tavern: string;
  rewards: RewardsDTO;
  location?: string;
  deadline?: number;
}

export interface AdventurerDTO {
  pubkey: string;
  name: string;
  about?: string;
  picture?: string;
  progress: { xp: number; level: number; rank: RankDTO; levelStartXp: number; nextLevelXp: number; xpIntoLevel: number; ratio: number };
  reputation: number;
  earnings: MoneyDTO[];
  questsCompleted: number;
  questsPosted: number;
  questsInProgress: number;
  averageRating: number | null;
  recentCompletions: { questAddress: string; questTitle: string; xp: number; rep: number; money?: MoneyDTO; rating: number; completedAt: number }[];
}

export interface AccountDTO {
  id: string;
  username: string;
  displayName: string;
  role: "user" | "admin";
  pubkey: string;
  createdAt: number;
}

export interface AuthResultDTO {
  token: string;
  expiresAt: number;
  account: AccountDTO;
}

export interface ModerationItemDTO {
  quest: QuestCardDTO;
  moderation: ModerationDTO;
}

export interface QuestRefDTO {
  pubkey: string;
  dTag: string;
}
