import type { ActivityRepository, AdventurerRepository, CategoryRepository } from "@/domain";

export function createCatalogUseCases(categories: CategoryRepository, adventurers: AdventurerRepository, activity: ActivityRepository) {
  return {
    categories: () => categories.list(),
    adventurer: (id: string) => adventurers.get(id),
    topAdventurers: (limit = 5) => adventurers.leaderboard(limit),
    recentActivity: (limit = 8) => activity.recent(limit),
  };
}
