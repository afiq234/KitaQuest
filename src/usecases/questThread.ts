import {
  type Comment,
  type NostrEvent,
  type Quest,
  type QuestApplication,
  type QuestCompletion,
  type QuestStatus,
  type QuestSubmission,
  type Vote,
  KIND,
  parseApplication,
  parseComment,
  parseCompletion,
  parseSubmission,
  parseVote,
  rewardsEqual,
} from "@/models";

/**
 * Everything that happened around one quest, derived from the events referencing it.
 * This is THE single place where quest-related events are interpreted
 * (used by both the write side — PublishEvent — and the read models).
 */
export interface QuestThread {
  /** oldest first, at most one per applicant (their first) */
  applications: QuestApplication[];
  /** latest submission by the current assignee */
  submission?: QuestSubmission;
  /** earliest valid completion receipt */
  completion?: QuestCompletion;
  /** latest vote per voter */
  votes: Map<string, Vote>;
  /** oldest first */
  comments: Comment[];
}

/** Kinds that reference a quest via an "a" (or "A" for comments) tag. */
export const QUEST_RELATED_KINDS = [
  KIND.QUEST_APPLICATION,
  KIND.QUEST_SUBMISSION,
  KIND.QUEST_COMPLETION,
  KIND.REACTION,
  KIND.COMMENT,
] as const;

/** Relay filters selecting every event that references a quest address. */
export function questRelatedFilters(address: string) {
  return [
    { kinds: [KIND.QUEST_APPLICATION, KIND.QUEST_SUBMISSION, KIND.QUEST_COMPLETION, KIND.REACTION], "#a": [address] },
    { kinds: [KIND.COMMENT], "#A": [address] },
  ];
}

/** The quest address an event refers to (undefined if it refers to none). */
export function referencedQuestAddress(event: NostrEvent): string | undefined {
  switch (event.kind) {
    case KIND.QUEST_APPLICATION:
      return parseApplication(event)?.questAddress;
    case KIND.QUEST_SUBMISSION:
      return parseSubmission(event)?.questAddress;
    case KIND.QUEST_COMPLETION:
      return parseCompletion(event)?.questAddress;
    case KIND.REACTION:
      return parseVote(event)?.questAddress;
    case KIND.COMMENT:
      return parseComment(event)?.questAddress;
    default:
      return undefined;
  }
}

const byTimeAsc = <T extends { createdAt: number; id: string }>(a: T, b: T) =>
  a.createdAt - b.createdAt || a.id.localeCompare(b.id);

/** A completion receipt counts only if issued by the quest giver, to the assignee, with the quest's exact rewards. */
export function isValidCompletion(quest: Quest, completion: QuestCompletion): boolean {
  return (
    completion.questAddress === quest.address &&
    completion.pubkey === quest.pubkey &&
    !!quest.assignee &&
    completion.adventurer === quest.assignee &&
    rewardsEqual(completion.rewards, quest.rewards)
  );
}

export function buildQuestThread(quest: Quest, related: NostrEvent[]): QuestThread {
  const events = [...related].sort((a, b) => a.created_at - b.created_at || a.id.localeCompare(b.id));
  const applications = new Map<string, QuestApplication>();
  const votes = new Map<string, Vote>();
  const comments: Comment[] = [];
  let submission: QuestSubmission | undefined;
  let completion: QuestCompletion | undefined;

  for (const event of events) {
    switch (event.kind) {
      case KIND.QUEST_APPLICATION: {
        const app = parseApplication(event);
        if (app?.questAddress === quest.address && app.pubkey !== quest.pubkey && !applications.has(app.pubkey))
          applications.set(app.pubkey, app);
        break;
      }
      case KIND.QUEST_SUBMISSION: {
        const sub = parseSubmission(event);
        if (sub?.questAddress === quest.address && quest.assignee && sub.pubkey === quest.assignee) submission = sub;
        break;
      }
      case KIND.QUEST_COMPLETION: {
        const receipt = parseCompletion(event);
        if (!completion && receipt && isValidCompletion(quest, receipt)) completion = receipt;
        break;
      }
      case KIND.REACTION: {
        const vote = parseVote(event);
        if (vote?.questAddress === quest.address) votes.set(vote.pubkey, vote);
        break;
      }
      case KIND.COMMENT: {
        const comment = parseComment(event);
        if (comment?.questAddress === quest.address) comments.push(comment);
        break;
      }
    }
  }

  return {
    applications: [...applications.values()].sort(byTimeAsc),
    submission,
    completion,
    votes,
    comments: comments.sort(byTimeAsc),
  };
}

/** The status users see. The ONE place effective quest status is computed. */
export function effectiveQuestStatus(
  quest: Quest,
  thread: Pick<QuestThread, "completion" | "submission">,
  now: number,
): QuestStatus {
  if (quest.postedStatus === "cancelled") return "cancelled";
  if (thread.completion) return "completed";
  if (quest.postedStatus === "assigned") return thread.submission ? "submitted" : "assigned";
  if (quest.deadline !== undefined && quest.deadline < now) return "expired";
  return "open";
}

export interface VoteTally {
  upvotes: number;
  downvotes: number;
  score: number;
}

export function tallyVotes(votes: Map<string, Vote>): VoteTally {
  let upvotes = 0;
  let downvotes = 0;
  for (const v of votes.values()) {
    if (v.direction === 1) upvotes++;
    else downvotes++;
  }
  return { upvotes, downvotes, score: upvotes - downvotes };
}
