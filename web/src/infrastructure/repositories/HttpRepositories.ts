import type {
  ActivityRepository,
  AdventurerRepository,
  AuthRepository,
  CategoryRepository,
  ModerationRepository,
  ModerationStatus,
  QuestRef,
  QuestRepository,
  QuestSearch,
} from "@/domain";
import { RequestError } from "@/domain";
import type { HttpClient } from "../http/HttpClient";
import type {
  AccountDTO,
  ActivityDTO,
  AdventurerDTO,
  AuthResultDTO,
  ModerationDTO,
  ModerationItemDTO,
  QuestCardDTO,
  QuestDetailDTO,
  QuestRefDTO,
  TavernDTO,
} from "../api/contract";
import { toAccount, toActivity, toAdventurer, toCategory, toModeration, toQuestDetail, toQuestDraftDTO, toQuestSummary, toSession } from "../api/mappers";

const questPath = (ref: QuestRef) => `/quests/${encodeURIComponent(ref.giverId)}/${encodeURIComponent(ref.slug)}`;

export class HttpAuthRepository implements AuthRepository {
  constructor(private readonly http: HttpClient) {}

  async register(input: { username: string; displayName: string; password: string }) {
    return toSession(await this.http.post<AuthResultDTO>("/auth/register", input));
  }

  async login(input: { username: string; password: string }) {
    return toSession(await this.http.post<AuthResultDTO>("/auth/login", input));
  }

  async logout() {
    await this.http.post<void>("/auth/logout");
  }

  async currentAccount() {
    return toAccount(await this.http.get<AccountDTO>("/auth/me"));
  }
}

export class HttpQuestRepository implements QuestRepository {
  constructor(private readonly http: HttpClient) {}

  async search(q: QuestSearch) {
    const cards = await this.http.get<QuestCardDTO[]>("/quests", {
      search: q.text,
      tavern: q.category,
      sort: q.sort,
      status: q.status,
      author: q.giverId,
      assignee: q.assigneeId,
      limit: q.limit,
    });
    return cards.map(toQuestSummary);
  }

  async get(ref: QuestRef) {
    try {
      return toQuestDetail(await this.http.get<QuestDetailDTO>(questPath(ref)));
    } catch (err) {
      if (err instanceof RequestError && err.status === 404) return null;
      throw err;
    }
  }

  async post(draft: Parameters<QuestRepository["post"]>[0]) {
    const ref = await this.http.post<QuestRefDTO>("/quests", toQuestDraftDTO(draft));
    return { giverId: ref.pubkey, slug: ref.dTag };
  }

  async apply(ref: QuestRef, message: string) {
    await this.http.post(`${questPath(ref)}/apply`, { message });
  }

  async assign(ref: QuestRef, adventurerId: string) {
    await this.http.post(`${questPath(ref)}/assign`, { adventurer: adventurerId });
  }

  async submitProof(ref: QuestRef, proof: { note: string; image?: string }) {
    await this.http.post(`${questPath(ref)}/submit`, proof);
  }

  async complete(ref: QuestRef, review: { rating: number; review: string }) {
    await this.http.post(`${questPath(ref)}/complete`, review);
  }

  async cancel(ref: QuestRef) {
    await this.http.post(`${questPath(ref)}/cancel`);
  }

  async comment(ref: QuestRef, content: string, parentId?: string) {
    await this.http.post(`${questPath(ref)}/comments`, { content, parentId });
  }

  async vote(ref: QuestRef, direction: 1 | -1 | 0) {
    await this.http.post(`${questPath(ref)}/vote`, { direction });
  }
}

export class HttpCategoryRepository implements CategoryRepository {
  constructor(private readonly http: HttpClient) {}

  async list() {
    return (await this.http.get<TavernDTO[]>("/taverns")).map(toCategory);
  }
}

export class HttpAdventurerRepository implements AdventurerRepository {
  constructor(private readonly http: HttpClient) {}

  async get(id: string) {
    return toAdventurer(await this.http.get<AdventurerDTO>(`/adventurers/${encodeURIComponent(id)}`));
  }

  async leaderboard(limit: number) {
    return (await this.http.get<AdventurerDTO[]>("/leaderboard", { limit })).map(toAdventurer);
  }
}

export class HttpActivityRepository implements ActivityRepository {
  constructor(private readonly http: HttpClient) {}

  async recent(limit: number) {
    return (await this.http.get<ActivityDTO[]>("/activity", { limit })).map(toActivity);
  }
}

export class HttpModerationRepository implements ModerationRepository {
  constructor(private readonly http: HttpClient) {}

  async queue(status: ModerationStatus) {
    const items = await this.http.get<ModerationItemDTO[]>("/admin/moderation", { status });
    return items.map((i) => ({ quest: toQuestSummary(i.quest), moderation: toModeration(i.moderation) }));
  }

  counts() {
    return this.http.get<Record<ModerationStatus, number>>("/admin/moderation/counts");
  }

  async review(ref: QuestRef, decision: { decision: "approve" } | { decision: "reject"; reason: string }) {
    return toModeration(await this.http.post<ModerationDTO>(`/admin/moderation/${encodeURIComponent(ref.giverId)}/${encodeURIComponent(ref.slug)}`, decision));
  }

  async accounts() {
    return (await this.http.get<AccountDTO[]>("/admin/accounts")).map(toAccount);
  }
}
