import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Session } from "@/domain";

interface SessionState {
  session: Session | null;
  setSession: (session: Session) => void;
  clear: () => void;
}

const DATE_KEYS = new Set(["expiresAt", "createdAt"]);

/** Signed-in session (client state). Persisted in localStorage; server data lives in TanStack Query. */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      setSession: (session) => set({ session }),
      clear: () => set({ session: null }),
    }),
    {
      name: "kitaquest.session",
      version: 1,
      storage: createJSONStorage(() => localStorage, {
        reviver: (key, value) => (DATE_KEYS.has(key) && typeof value === "string" ? new Date(value) : value),
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.session && state.session.expiresAt.getTime() <= Date.now()) state.clear();
      },
    },
  ),
);

/** Selectors */
export const useAccount = () => useSessionStore((s) => s.session?.account ?? null);
export const getToken = () => useSessionStore.getState().session?.token ?? null;
