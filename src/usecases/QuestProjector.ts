import type { QuestCardDTO, QuestDetailDTO, TavernRefDTO } from "@/models";
import type { GuildSnapshot, QuestRecord } from "./GuildSnapshot";
import { tallyVotes } from "./questThread";

/** Builds quest read models (cards / detail) from a GuildSnapshot. */
export class QuestProjector {
  constructor(private readonly snapshot: GuildSnapshot) {}

  tavernRef(address: string): TavernRefDTO | null {
    const tavern = this.snapshot.tavern(address);
    return tavern ? { address: tavern.address, slug: tavern.slug, name: tavern.name, emoji: tavern.emoji } : null;
  }

  card(record: QuestRecord, now: number, viewer?: string): QuestCardDTO {
    const { quest, thread } = record;
    const tally = tallyVotes(thread.votes);
    const dto: QuestCardDTO = {
      id: quest.id,
      address: quest.address,
      pubkey: quest.pubkey,
      dTag: quest.dTag,
      author: this.snapshot.author(quest.pubkey),
      tavern: this.tavernRef(quest.tavern),
      title: quest.title,
      description: quest.description,
      category: quest.category,
      difficulty: quest.difficulty,
      rewards: quest.rewards,
      createdAt: record.firstSeen,
      updatedAt: record.updatedAt,
      status: this.snapshot.status(record, now),
      score: tally.score,
      upvotes: tally.upvotes,
      downvotes: tally.downvotes,
      commentCount: thread.comments.length,
      applicantCount: thread.applications.length,
    };
    if (quest.location) dto.location = quest.location;
    if (quest.deadline !== undefined) dto.deadline = quest.deadline;
    if (quest.assignee) dto.assignee = this.snapshot.author(quest.assignee);
    if (viewer) {
      const vote = thread.votes.get(viewer);
      if (vote) dto.myVote = { direction: vote.direction, eventId: vote.id };
      dto.viewerApplied = thread.applications.some((a) => a.pubkey === viewer);
    }
    return dto;
  }

  detail(record: QuestRecord, now: number, viewer?: string): QuestDetailDTO {
    const { thread } = record;
    const author = (pubkey: string) => this.snapshot.author(pubkey);
    const dto: QuestDetailDTO = {
      ...this.card(record, now, viewer),
      applications: thread.applications.map((a) => ({
        id: a.id,
        author: author(a.pubkey),
        message: a.message,
        createdAt: a.createdAt,
      })),
      comments: thread.comments.map((c) => {
        const comment = { id: c.id, author: author(c.pubkey), content: c.content, createdAt: c.createdAt };
        return c.parentId ? { ...comment, parentId: c.parentId } : comment;
      }),
    };
    if (thread.submission) {
      const s = thread.submission;
      dto.submission = { id: s.id, author: author(s.pubkey), note: s.note, createdAt: s.createdAt };
      if (s.image) dto.submission.image = s.image;
    }
    if (thread.completion) {
      const c = thread.completion;
      dto.completion = {
        id: c.id,
        adventurer: author(c.adventurer),
        rewards: c.rewards,
        rating: c.rating,
        review: c.review,
        createdAt: c.createdAt,
      };
    }
    return dto;
  }
}
