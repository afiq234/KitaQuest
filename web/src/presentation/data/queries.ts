import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { ModerationStatus, QuestRef, QuestSearch } from "@/domain";
import { useUseCases } from "../di/UseCasesContext";
import { useAccount } from "../stores/sessionStore";
import { queryKeys } from "./queryKeys";

/** Read-side gateways (the "Model" presenters talk to). Viewer id is part of keys so data refetches on sign-in/out. */

export function useCategories() {
  const { catalog } = useUseCases();
  return useQuery({ queryKey: queryKeys.categories, queryFn: catalog.categories, staleTime: 5 * 60_000 });
}

export function useQuestSearch(query: QuestSearch, options: { enabled?: boolean } = {}) {
  const { quests } = useUseCases();
  const viewer = useAccount()?.personId ?? null;
  return useQuery({
    queryKey: queryKeys.quests.search(query, viewer),
    queryFn: () => quests.search(query),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}

export function useQuestDetail(ref: QuestRef) {
  const { quests } = useUseCases();
  const viewer = useAccount()?.personId ?? null;
  return useQuery({ queryKey: queryKeys.quests.detail(ref, viewer), queryFn: () => quests.get(ref) });
}

export function useAdventurer(id: string) {
  const { catalog } = useUseCases();
  return useQuery({ queryKey: queryKeys.adventurers.one(id), queryFn: () => catalog.adventurer(id) });
}

export function useTopAdventurers(limit = 5) {
  const { catalog } = useUseCases();
  return useQuery({ queryKey: queryKeys.adventurers.top(limit), queryFn: () => catalog.topAdventurers(limit), staleTime: 60_000 });
}

export function useRecentActivity(limit = 8) {
  const { catalog } = useUseCases();
  return useQuery({ queryKey: queryKeys.activity.recent(limit), queryFn: () => catalog.recentActivity(limit), refetchInterval: 30_000 });
}

export function useModerationQueue(status: ModerationStatus) {
  const { moderation } = useUseCases();
  return useQuery({ queryKey: queryKeys.moderation.queue(status), queryFn: () => moderation.queue(status) });
}

export function useModerationCounts() {
  const { moderation } = useUseCases();
  return useQuery({ queryKey: queryKeys.moderation.counts, queryFn: moderation.counts });
}

export function useAccounts() {
  const { moderation } = useUseCases();
  return useQuery({ queryKey: queryKeys.moderation.accounts, queryFn: moderation.accounts });
}
