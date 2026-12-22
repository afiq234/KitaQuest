import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { QuestRef, VoteDirection } from "@/domain";
import { useUseCases } from "../di/UseCasesContext";
import { useSessionStore } from "../stores/sessionStore";
import { queryKeys } from "./queryKeys";

/** Write-side gateways. Each mutation invalidates the reads it affects. */

export function useAuthMutations() {
  const { auth } = useUseCases();
  const client = useQueryClient();
  const setSession = useSessionStore((s) => s.setSession);
  const clear = useSessionStore((s) => s.clear);

  const login = useMutation({ mutationFn: auth.login, onSuccess: setSession });
  const register = useMutation({ mutationFn: auth.register, onSuccess: setSession });
  const logout = useMutation({
    mutationFn: () => auth.logout().catch(() => undefined),
    onSettled: () => {
      clear();
      client.removeQueries({ queryKey: queryKeys.moderation.all });
    },
  });
  return { login, register, logout };
}

function useInvalidateQuests() {
  const client = useQueryClient();
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.quests.all }),
      client.invalidateQueries({ queryKey: queryKeys.adventurers.all }),
      client.invalidateQueries({ queryKey: queryKeys.categories }),
      client.invalidateQueries({ queryKey: queryKeys.activity.all }),
    ]);
}

export function usePostQuest() {
  const { quests } = useUseCases();
  const invalidate = useInvalidateQuests();
  return useMutation({ mutationFn: quests.post, onSuccess: invalidate });
}

export function useQuestMutations(ref: QuestRef) {
  const { quests } = useUseCases();
  const invalidate = useInvalidateQuests();
  const options = { onSuccess: invalidate };
  return {
    apply: useMutation({ mutationFn: (message: string) => quests.apply(ref, message), ...options }),
    assign: useMutation({ mutationFn: (adventurerId: string) => quests.assign(ref, adventurerId), ...options }),
    submitProof: useMutation({ mutationFn: (p: { note: string; image?: string }) => quests.submitProof(ref, p.note, p.image), ...options }),
    complete: useMutation({ mutationFn: (r: { rating: number; review: string }) => quests.complete(ref, r.rating, r.review), ...options }),
    cancel: useMutation({ mutationFn: () => quests.cancel(ref), ...options }),
    comment: useMutation({ mutationFn: (c: { content: string; parentId?: string }) => quests.comment(ref, c.content, c.parentId), ...options }),
    vote: useMutation({
      mutationFn: (v: { current: VoteDirection | undefined; clicked: VoteDirection }) => quests.toggleVote(ref, v.current, v.clicked),
      ...options,
    }),
  };
}

export function useReviewListing() {
  const { moderation } = useUseCases();
  const client = useQueryClient();
  const onSuccess = () =>
    Promise.all([client.invalidateQueries({ queryKey: queryKeys.moderation.all }), client.invalidateQueries({ queryKey: queryKeys.quests.all })]);
  return {
    approve: useMutation({ mutationFn: moderation.approve, onSuccess }),
    reject: useMutation({ mutationFn: (v: { ref: QuestRef; reason: string }) => moderation.reject(v.ref, v.reason), onSuccess }),
  };
}
