/**
 * APPLICATION — use cases. Orchestrates domain rules + repository ports.
 * Framework-free: presentation calls these through TanStack Query hooks.
 */
import type { ActivityRepository, AdventurerRepository, AuthRepository, CategoryRepository, ModerationRepository, QuestRepository } from "@/domain";
import { createAuthUseCases } from "./use-cases/authUseCases";
import { createCatalogUseCases } from "./use-cases/catalogUseCases";
import { createModerationUseCases } from "./use-cases/moderationUseCases";
import { createQuestUseCases } from "./use-cases/questUseCases";

export interface Repositories {
  auth: AuthRepository;
  quests: QuestRepository;
  categories: CategoryRepository;
  adventurers: AdventurerRepository;
  activity: ActivityRepository;
  moderation: ModerationRepository;
}

export function createUseCases(repos: Repositories) {
  return {
    auth: createAuthUseCases(repos.auth),
    quests: createQuestUseCases(repos.quests),
    catalog: createCatalogUseCases(repos.categories, repos.adventurers, repos.activity),
    moderation: createModerationUseCases(repos.moderation),
  };
}

export type UseCases = ReturnType<typeof createUseCases>;
