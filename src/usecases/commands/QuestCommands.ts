import { z } from "zod";
import {
  type CommandResultDTO,
  type EventTemplate,
  KIND,
  buildApplicationEvent,
  buildCommentEvent,
  buildCompletionEvent,
  buildDeletionEvent,
  buildQuestEvent,
  buildQuestStatusEvent,
  buildSubmissionEvent,
  buildVoteEvent,
  getTagValue,
  isHex64,
  makeAddress,
  questDraftSchema,
} from "@/models";
import type { Account, Clock, ContentScreener, EventSigner, ScreenInput } from "../ports";
import { firstIssue, forbidden, invalid, notFound } from "../errors";
import type { GuildReadModel } from "../GuildReadModel";
import type { QuestRecord } from "../GuildSnapshot";
import type { PublishEvent } from "../PublishEvent";
import type { ModerationPolicy } from "../moderation";

export interface QuestRef {
  pubkey: string;
  dTag: string;
}

export interface QuestCommandsDeps {
  publish: PublishEvent;
  signer: EventSigner;
  readModel: GuildReadModel;
  moderation: ModerationPolicy;
  screener: ContentScreener;
  clock: Clock;
}

const applySchema = z.object({ message: z.string().trim().min(1, "Write a short message to the quest giver").max(1000) });
const assignSchema = z.object({ adventurer: z.string().refine(isHex64, "Choose an applicant") });
const submitSchema = z.object({
  note: z.string().trim().min(1, "Describe what you did").max(2000),
  image: z.url("Proof image must be a link").optional().or(z.literal("").transform(() => undefined)),
});
const completeSchema = z.object({ rating: z.number().int().min(1).max(5), review: z.string().trim().max(1000).default("") });
const commentSchema = z.object({ content: z.string().trim().min(1, "Write something first").max(2000), parentId: z.string().optional() });
const voteSchema = z.object({ direction: z.union([z.literal(1), z.literal(-1), z.literal(0)]) });

function parse<T>(schema: z.ZodType<T>, input: unknown, fallback: string): T {
  const result = schema.safeParse(input ?? {});
  if (!result.success) throw invalid(firstIssue(result.error, fallback));
  return result.data;
}

/** "invalid: quest is not open" → "Quest is not open" */
const readable = (message: string) => {
  const text = message.replace(/^[a-z-]+:\s*/, "");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/**
 * Write commands for signed-in web accounts. Each command builds a Nostr event with the
 * shared model builders, signs it with the account's custodial key and runs it through
 * PublishEvent — so the guild's rules are enforced in exactly one place.
 */
export class QuestCommands {
  constructor(private readonly deps: QuestCommandsDeps) {}

  /* ---------- helpers ---------- */

  /** Signs with the node clock, unless `createdAt` is given (quest re-publishes must be newer than the last version). */
  private async sign(account: Account, template: EventTemplate, createdAt = this.deps.clock.now()): Promise<CommandResultDTO> {
    const secretKey = Uint8Array.from(Buffer.from(account.secretKeyHex, "hex"));
    const event = this.deps.signer.sign({ ...template, created_at: createdAt }, secretKey);
    const result = await this.deps.publish.execute(event);
    if (!result.ok) throw invalid(readable(result.message));
    return { ok: true, eventId: result.eventId };
  }

  private async screen(input: ScreenInput): Promise<void> {
    const result = await this.deps.screener.screen(input);
    if (result.verdict === "block")
      throw invalid(`This can't be posted: it looks like it breaks the guild rules (${result.flags.join(", ")}).`);
  }

  /** Loads a quest the account may interact with (public, or their own). */
  private async quest(account: Account, ref: QuestRef): Promise<QuestRecord> {
    const address = makeAddress(KIND.QUEST, ref.pubkey, ref.dTag);
    const [snapshot, view] = await Promise.all([this.deps.readModel.snapshot(), this.deps.moderation.view()]);
    const record = snapshot.quest(address);
    if (!record) throw notFound("Quest not found");
    const own = record.quest.pubkey === account.pubkey;
    if (!own && !view.isPublic(address, record.quest.pubkey)) throw notFound("Quest not found");
    return record;
  }

  private async ownQuest(account: Account, ref: QuestRef): Promise<QuestRecord> {
    const record = await this.quest(account, ref);
    if (record.quest.pubkey !== account.pubkey) throw forbidden("Only the quest giver can do that");
    return record;
  }

  private nextVersionTime(previous: number): number {
    return Math.max(this.deps.clock.now(), previous + 1);
  }

  /* ---------- commands ---------- */

  async postQuest(account: Account, input: unknown): Promise<QuestRef> {
    const parsed = questDraftSchema.safeParse(input);
    if (!parsed.success) throw invalid(firstIssue(parsed.error, "Check the quest details"));
    const draft = parsed.data;
    await this.screen({ kind: "quest", text: `${draft.title}\n${draft.description}\n${draft.location ?? ""}\n${draft.rewards.item ?? ""}` });
    const template = buildQuestEvent(draft);
    await this.sign(account, template);
    return { pubkey: account.pubkey, dTag: getTagValue(template, "d")! };
  }

  async apply(account: Account, ref: QuestRef, input: unknown): Promise<CommandResultDTO> {
    const { message } = parse(applySchema, input, "Check your application");
    await this.screen({ kind: "comment", text: message });
    const { quest } = await this.quest(account, ref);
    return this.sign(account, buildApplicationEvent(quest, message));
  }

  async assign(account: Account, ref: QuestRef, input: unknown): Promise<CommandResultDTO> {
    const { adventurer } = parse(assignSchema, input, "Choose an applicant");
    const { quest } = await this.ownQuest(account, ref);
    const at = this.nextVersionTime(quest.createdAt);
    return this.sign(account, buildQuestStatusEvent(quest, "assigned", adventurer, at), at);
  }

  async submit(account: Account, ref: QuestRef, input: unknown): Promise<CommandResultDTO> {
    const { note, image } = parse(submitSchema, input, "Check your proof");
    await this.screen({ kind: "comment", text: note });
    const { quest } = await this.quest(account, ref);
    return this.sign(account, buildSubmissionEvent(quest, note, image));
  }

  async complete(account: Account, ref: QuestRef, input: unknown): Promise<CommandResultDTO> {
    const { rating, review } = parse(completeSchema, input, "Check your review");
    const { quest } = await this.ownQuest(account, ref);
    if (!quest.assignee) throw invalid("This quest has no assigned adventurer");
    return this.sign(account, buildCompletionEvent(quest, quest.assignee, rating, review));
  }

  async cancel(account: Account, ref: QuestRef): Promise<CommandResultDTO> {
    const { quest } = await this.ownQuest(account, ref);
    const at = this.nextVersionTime(quest.createdAt);
    return this.sign(account, buildQuestStatusEvent(quest, "cancelled", undefined, at), at);
  }

  async comment(account: Account, ref: QuestRef, input: unknown): Promise<CommandResultDTO> {
    const { content, parentId } = parse(commentSchema, input, "Check your comment");
    await this.screen({ kind: "comment", text: content });
    const { quest, thread } = await this.quest(account, ref);
    let parent: { id: string; pubkey: string } | undefined;
    if (parentId) {
      const found = thread.comments.find((c) => c.id === parentId);
      if (!found) throw notFound("The comment you replied to no longer exists");
      parent = { id: found.id, pubkey: found.pubkey };
    }
    return this.sign(account, buildCommentEvent(quest, content, parent));
  }

  /** direction 0 clears the account's vote. */
  async vote(account: Account, ref: QuestRef, input: unknown): Promise<CommandResultDTO | { ok: true; eventId: null }> {
    const { direction } = parse(voteSchema, input, "Invalid vote");
    const { quest, thread } = await this.quest(account, ref);
    const current = thread.votes.get(account.pubkey);
    if (direction === 0) {
      if (!current) return { ok: true, eventId: null };
      return this.sign(account, buildDeletionEvent([current.id]));
    }
    if (current?.direction === direction) return { ok: true, eventId: current.id };
    return this.sign(account, buildVoteEvent(quest, direction));
  }
}
