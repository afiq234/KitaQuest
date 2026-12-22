/**
 * PORTS — what the app needs from a backend. Infrastructure provides implementations
 * (today: HTTP to a KitaQuest guild node). Swapping the backend means writing new adapters only.
 */
import type {
  Account,
  Activity,
  Adventurer,
  Category,
  Moderation,
  ModerationDecision,
  ModerationStatus,
  QuestDetail,
  QuestRef,
  QuestSearch,
  QuestSummary,
  Session,
  VoteDirection,
} from "../entities";
import type { Credentials, QuestDraft, Registration } from "../rules";

export interface AuthRepository {
  register(input: Omit<Registration, "confirmPassword">): Promise<Session>;
  login(input: Credentials): Promise<Session>;
  logout(): Promise<void>;
  currentAccount(): Promise<Account>;
}

export interface QuestRepository {
  search(query: QuestSearch): Promise<QuestSummary[]>;
  get(ref: QuestRef): Promise<QuestDetail | null>;
  post(draft: QuestDraft): Promise<QuestRef>;
  apply(ref: QuestRef, message: string): Promise<void>;
  assign(ref: QuestRef, adventurerId: string): Promise<void>;
  submitProof(ref: QuestRef, proof: { note: string; image?: string }): Promise<void>;
  complete(ref: QuestRef, review: { rating: number; review: string }): Promise<void>;
  cancel(ref: QuestRef): Promise<void>;
  comment(ref: QuestRef, content: string, parentId?: string): Promise<void>;
  vote(ref: QuestRef, direction: VoteDirection | 0): Promise<void>;
}

export interface CategoryRepository {
  list(): Promise<Category[]>;
}

export interface AdventurerRepository {
  get(id: string): Promise<Adventurer>;
  leaderboard(limit: number): Promise<Adventurer[]>;
}

export interface ActivityRepository {
  recent(limit: number): Promise<Activity[]>;
}

export interface ModerationItem {
  quest: QuestSummary;
  moderation: Moderation;
}

export interface ModerationRepository {
  queue(status: ModerationStatus): Promise<ModerationItem[]>;
  counts(): Promise<Record<ModerationStatus, number>>;
  review(ref: QuestRef, decision: ModerationDecision): Promise<Moderation>;
  accounts(): Promise<Account[]>;
}
