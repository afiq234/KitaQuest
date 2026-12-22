import { type AuthRepository, type Session, credentialsSchema, registrationSchema } from "@/domain";
import { validate } from "./validate";

export function createAuthUseCases(repo: AuthRepository) {
  return {
    async register(input: unknown): Promise<Session> {
      const { confirmPassword: _ignored, ...registration } = validate(registrationSchema, input);
      return repo.register(registration);
    },
    async login(input: unknown): Promise<Session> {
      return repo.login(validate(credentialsSchema, input));
    },
    logout: () => repo.logout(),
    currentAccount: () => repo.currentAccount(),
  };
}
