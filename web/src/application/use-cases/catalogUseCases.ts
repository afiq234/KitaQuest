import type { AdventurerRepository, CategoryRepository } from "@/domain";

export function createCatalogUseCases(categories: CategoryRepository, adventurers: AdventurerRepository) {
  return {
    categories: () => categories.list(),
    adventurer: (id: string) => adventurers.get(id),
    topAdventurers: (limit = 5) => adventurers.leaderboard(limit),
  };
}
