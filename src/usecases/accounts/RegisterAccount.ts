import { z } from "zod";
import { type AuthResultDTO, buildProfileEvent } from "@/models";
import type { Account, AccountRepository, AccountRole, EventSigner, Logger } from "../ports";
import { conflict, firstIssue, invalid } from "../errors";
import type { PublishEvent } from "../PublishEvent";
import { type SessionIssuerDeps, displayNameSchema, issueSession, passwordSchema, usernameSchema } from "./shared";

export const registerSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  displayName: displayNameSchema,
});

export interface RegisterAccountDeps extends SessionIssuerDeps {
  accounts: AccountRepository;
  signer: EventSigner;
  publish: PublishEvent;
  logger: Logger;
}

/**
 * POST /api/auth/register — creates an account with a fresh custodial Nostr identity,
 * publishes its profile (kind 0) and signs the user in.
 */
export class RegisterAccount {
  constructor(private readonly deps: RegisterAccountDeps) {}

  async execute(input: unknown, role: AccountRole = "user"): Promise<AuthResultDTO> {
    const parsed = registerSchema.safeParse(input);
    if (!parsed.success) throw invalid(firstIssue(parsed.error, "Check your details"));
    const account = await this.create(parsed.data, role);
    return issueSession(this.deps, account);
  }

  /** Creates the account without starting a session (used to seed the admin). */
  async create(input: z.infer<typeof registerSchema>, role: AccountRole): Promise<Account> {
    const { accounts, secrets, signer, clock, publish } = this.deps;
    if (await accounts.findByUsername(input.username)) throw conflict("That username is taken");

    const secretKey = secrets.generateSecretKey();
    const pubkey = signer.publicKey(secretKey);
    const profile = signer.sign({ ...buildProfileEvent({ name: input.displayName }), created_at: clock.now() }, secretKey);
    const published = await publish.execute(profile);
    if (!published.ok) throw invalid(`Could not create your profile: ${published.message}`);

    const account: Account = {
      id: secrets.randomId(),
      username: input.username,
      displayName: input.displayName,
      role,
      pubkey,
      secretKeyHex: Buffer.from(secretKey).toString("hex"),
      passwordHash: await secrets.hashPassword(input.password),
      createdAt: clock.now(),
    };
    await accounts.create(account);
    this.deps.logger.info("account registered", { username: account.username, role });
    return account;
  }
}
