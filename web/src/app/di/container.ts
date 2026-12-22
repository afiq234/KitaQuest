/**
 * COMPOSITION ROOT — the only place that picks concrete implementations.
 * To point the app at a different backend, swap createHttpRepositories for other adapters here.
 */
import { QueryClient } from "@tanstack/react-query";
import { createUseCases } from "@/application";
import { RequestError } from "@/domain";
import { createHttpRepositories } from "@/infrastructure";
import { getToken, useSessionStore } from "@/presentation/stores/sessionStore";

const apiOrigin = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

export function createContainer() {
  const repositories = createHttpRepositories({
    baseUrl: `${apiOrigin}/api`,
    getToken,
    onUnauthorized: () => useSessionStore.getState().clear(),
  });

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        refetchOnWindowFocus: true,
        retry: (count, err) => !(err instanceof RequestError && err.status >= 400 && err.status < 500) && count < 2,
      },
      mutations: { retry: false },
    },
  });

  return { useCases: createUseCases(repositories), queryClient };
}

export type Container = ReturnType<typeof createContainer>;
