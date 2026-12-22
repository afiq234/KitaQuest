import type { ModerationDTO } from "@/models";
import type { ModerationRecord, ModerationRepository } from "../ports";

/**
 * Answers "may the public see this quest?".
 * Quests by trusted authors (the node and its demo NPCs) are approved by default;
 * every other quest stays pending until it has an approved moderation record.
 */
export class ModerationPolicy {
  constructor(
    private readonly repo: ModerationRepository,
    private readonly trustedAuthors: ReadonlySet<string> = new Set(),
  ) {}

  isTrusted(pubkey: string): boolean {
    return this.trustedAuthors.has(pubkey);
  }

  async view(): Promise<ModerationView> {
    const records = await this.repo.all();
    return new ModerationView(new Map(records.map((r) => [r.address, r])), this.trustedAuthors);
  }
}

export function toModerationDTO(record: ModerationRecord): ModerationDTO {
  const dto: ModerationDTO = { status: record.status, flags: record.flags };
  if (record.reason) dto.reason = record.reason;
  if (record.reviewedBy) dto.reviewedBy = record.reviewedBy;
  if (record.reviewedAt !== undefined) dto.reviewedAt = record.reviewedAt;
  return dto;
}

/** Point-in-time moderation lookup, built once per request. */
export class ModerationView {
  constructor(
    private readonly records: ReadonlyMap<string, ModerationRecord>,
    private readonly trusted: ReadonlySet<string>,
  ) {}

  resolve(address: string, pubkey: string): ModerationDTO {
    const record = this.records.get(address);
    if (record) return toModerationDTO(record);
    return { status: this.trusted.has(pubkey) ? "approved" : "pending", flags: [] };
  }

  isPublic(address: string, pubkey: string): boolean {
    return this.resolve(address, pubkey).status === "approved";
  }
}
