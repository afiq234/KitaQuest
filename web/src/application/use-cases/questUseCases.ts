import { type QuestRef, type QuestRepository, type QuestSearch, type VoteDirection, ValidationError, questDraftSchema } from "@/domain";
import { requireText, validate } from "./validate";

export function createQuestUseCases(repo: QuestRepository) {
  return {
    search: (query: QuestSearch) => repo.search(query),
    get: (ref: QuestRef) => repo.get(ref),
    post: (input: unknown) => repo.post(validate(questDraftSchema, input)),
    apply: (ref: QuestRef, message: string) => repo.apply(ref, requireText(message, "Write a short message to the quest giver", 1000)),
    assign: (ref: QuestRef, adventurerId: string) => repo.assign(ref, adventurerId),
    submitProof: (ref: QuestRef, note: string, image?: string) => {
      const link = image?.trim() || undefined;
      if (link && !/^https?:\/\//.test(link)) throw new ValidationError("Proof image must be a http(s) link");
      return repo.submitProof(ref, { note: requireText(note, "Describe what you did"), image: link });
    },
    complete: (ref: QuestRef, rating: number, review: string) => {
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ValidationError("Choose a rating from 1 to 5");
      return repo.complete(ref, { rating, review: review.trim() });
    },
    cancel: (ref: QuestRef) => repo.cancel(ref),
    comment: (ref: QuestRef, content: string, parentId?: string) => repo.comment(ref, requireText(content, "Write something first"), parentId),
    /** Clicking the same direction again clears the vote. */
    toggleVote: (ref: QuestRef, current: VoteDirection | undefined, clicked: VoteDirection) =>
      repo.vote(ref, current === clicked ? 0 : clicked),
  };
}
