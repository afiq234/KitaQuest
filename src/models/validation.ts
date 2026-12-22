import { KIND, ALLOWED_KINDS } from "./kinds";
import { type NostrEvent, isHex64 } from "./nostr";
import { parseQuest, questDraftSchema, questToDraft } from "./quest";
import { parseTavern } from "./tavern";
import { parseProfile } from "./profile";
import {
  parseApplication,
  parseComment,
  parseCompletion,
  parseSubmission,
  parseVote,
  deletionTargets,
} from "./interactions";

export type ValidationResult = { ok: true } | { ok: false; reason: string };

const ok: ValidationResult = { ok: true };
const fail = (reason: string): ValidationResult => ({ ok: false, reason: `invalid: ${reason}` });

export const MAX_CONTENT_LENGTH = 8000;
export const MAX_TAGS = 50;

/**
 * Structural validation of a single event — no knowledge of other events.
 * State-dependent rules (who may assign, duplicates…) live in the use cases.
 */
export function validateEventShape(event: NostrEvent): ValidationResult {
  if (!isHex64(event.id) || !isHex64(event.pubkey)) return fail("bad id or pubkey");
  if (!ALLOWED_KINDS.has(event.kind)) return { ok: false, reason: `blocked: kind ${event.kind} is not accepted by this guild node` };
  if (!Array.isArray(event.tags) || event.tags.length > MAX_TAGS) return fail("too many tags");
  if (typeof event.content !== "string" || event.content.length > MAX_CONTENT_LENGTH) return fail("content too long");

  switch (event.kind) {
    case KIND.PROFILE:
      return parseProfile(event) ? ok : fail("profile content must be JSON");
    case KIND.TAVERN:
      return parseTavern(event) ? ok : fail("tavern needs d and name tags");
    case KIND.QUEST: {
      const quest = parseQuest(event);
      if (!quest) return fail("quest is missing required tags");
      const check = questDraftSchema.safeParse(questToDraft(quest));
      if (!check.success) return fail(check.error.issues[0]?.message ?? "quest draft invalid");
      if (quest.postedStatus === "assigned" && !quest.assignee) return fail("assigned quest needs a p tag");
      return ok;
    }
    case KIND.QUEST_APPLICATION:
      return parseApplication(event) ? ok : fail("application must reference a quest");
    case KIND.QUEST_SUBMISSION:
      return parseSubmission(event) ? ok : fail("submission must reference a quest");
    case KIND.QUEST_COMPLETION:
      return parseCompletion(event) ? ok : fail("completion needs quest, adventurer and rating 1-5");
    case KIND.REACTION:
      return parseVote(event) ? ok : fail("vote must be '+' or '-' on a quest");
    case KIND.COMMENT: {
      if (!parseComment(event)) return fail("comment must reference a quest");
      return event.content.trim().length > 0 ? ok : fail("empty comment");
    }
    case KIND.DELETION:
      return deletionTargets(event).length > 0 ? ok : fail("deletion must reference events");
    default:
      return fail("unknown kind");
  }
}
