import type {
  Account,
  Activity,
  Adventurer,
  Category,
  CategoryRef,
  Moderation,
  Person,
  QuestDetail,
  QuestDraft,
  QuestRef,
  QuestSummary,
  QuestType,
  Session,
} from "@/domain";
import type {
  AccountDTO,
  ActivityDTO,
  AdventurerDTO,
  AuthResultDTO,
  AuthorDTO,
  ModerationDTO,
  QuestCardDTO,
  QuestDetailDTO,
  QuestDraftDTO,
  TavernDTO,
  TavernRefDTO,
} from "./contract";

const date = (seconds: number) => new Date(seconds * 1000);
const seconds = (d: Date) => Math.floor(d.getTime() / 1000);

/** Category ids are the node's tavern addresses; slugs are used in URLs. */
export const toCategory = (t: TavernDTO): Category => ({
  id: t.address,
  slug: t.slug,
  name: t.name,
  description: t.description,
  emoji: t.emoji,
  questCount: t.questCount,
  openQuestCount: t.openQuestCount,
});

const toCategoryRef = (t: TavernRefDTO | null): CategoryRef | null => (t ? { id: t.address, slug: t.slug, name: t.name, emoji: t.emoji } : null);

export const toPerson = (a: AuthorDTO): Person => ({
  id: a.pubkey,
  name: a.name,
  picture: a.picture,
  level: a.level,
  rank: a.rank,
  reputation: a.reputation,
});

export const toModeration = (m: ModerationDTO): Moderation => ({
  status: m.status,
  flags: m.flags,
  reason: m.reason,
  reviewedBy: m.reviewedBy,
  reviewedAt: m.reviewedAt === undefined ? undefined : date(m.reviewedAt),
});

export const toQuestSummary = (q: QuestCardDTO): QuestSummary => ({
  ref: { giverId: q.pubkey, slug: q.dTag },
  title: q.title,
  description: q.description,
  type: q.category as QuestType,
  difficulty: q.difficulty,
  rewards: q.rewards,
  location: q.location,
  deadline: q.deadline === undefined ? undefined : date(q.deadline),
  createdAt: date(q.createdAt),
  status: q.status,
  giver: toPerson(q.author),
  assignee: q.assignee ? toPerson(q.assignee) : undefined,
  category: toCategoryRef(q.tavern),
  votes: { score: q.score, up: q.upvotes, down: q.downvotes, mine: q.myVote?.direction },
  viewerApplied: q.viewerApplied ?? false,
  commentCount: q.commentCount,
  applicantCount: q.applicantCount,
  moderation: q.moderation ? toModeration(q.moderation) : undefined,
});

export const toQuestDetail = (q: QuestDetailDTO): QuestDetail => ({
  ...toQuestSummary(q),
  applications: q.applications.map((a) => ({ id: a.id, author: toPerson(a.author), message: a.message, createdAt: date(a.createdAt) })),
  submission: q.submission && {
    id: q.submission.id,
    author: toPerson(q.submission.author),
    note: q.submission.note,
    image: q.submission.image,
    createdAt: date(q.submission.createdAt),
  },
  completion: q.completion && {
    id: q.completion.id,
    adventurer: toPerson(q.completion.adventurer),
    rewards: q.completion.rewards,
    rating: q.completion.rating,
    review: q.completion.review,
    createdAt: date(q.completion.createdAt),
  },
  comments: q.comments.map((c) => ({ id: c.id, author: toPerson(c.author), content: c.content, parentId: c.parentId, createdAt: date(c.createdAt) })),
});

export const toQuestDraftDTO = (d: QuestDraft): QuestDraftDTO => ({
  title: d.title,
  description: d.description,
  category: d.type,
  difficulty: d.difficulty,
  tavern: d.categoryId,
  rewards: {
    xp: d.xp,
    rep: d.rep,
    ...(d.moneyAmount ? { money: { amount: d.moneyAmount, currency: d.currency } } : {}),
    ...(d.item ? { item: d.item } : {}),
  },
  ...(d.location ? { location: d.location } : {}),
  ...(d.deadline ? { deadline: seconds(d.deadline) } : {}),
});

/** "30500:<pubkey>:<d>" → QuestRef */
export function refFromAddress(address: string): QuestRef | null {
  const [, pubkey, ...rest] = address.split(":");
  const slug = rest.join(":");
  return pubkey && slug ? { giverId: pubkey, slug } : null;
}

export const toAdventurer = (a: AdventurerDTO): Adventurer => ({
  id: a.pubkey,
  name: a.name,
  about: a.about,
  picture: a.picture,
  progress: {
    xp: a.progress.xp,
    level: a.progress.level,
    rank: a.progress.rank,
    fraction: a.progress.ratio,
    xpToNext: Math.max(0, a.progress.nextLevelXp - a.progress.xp),
  },
  reputation: a.reputation,
  earnings: a.earnings,
  questsCompleted: a.questsCompleted,
  questsPosted: a.questsPosted,
  questsInProgress: a.questsInProgress,
  averageRating: a.averageRating,
  recentCompletions: a.recentCompletions.map((c) => ({
    ref: refFromAddress(c.questAddress),
    title: c.questTitle,
    xp: c.xp,
    rep: c.rep,
    money: c.money,
    rating: c.rating,
    completedAt: date(c.completedAt),
  })),
});

export const toActivity = (a: ActivityDTO): Activity => ({
  id: a.id,
  type: a.type,
  actor: toPerson(a.actor),
  quest: { ref: refFromAddress(a.questAddress), title: a.questTitle },
  xp: a.xp,
  at: date(a.at),
});

export const toAccount = (a: AccountDTO): Account => ({
  id: a.id,
  username: a.username,
  displayName: a.displayName,
  role: a.role,
  personId: a.pubkey,
  createdAt: date(a.createdAt),
});

export const toSession = (r: AuthResultDTO): Session => ({ token: r.token, expiresAt: date(r.expiresAt), account: toAccount(r.account) });
