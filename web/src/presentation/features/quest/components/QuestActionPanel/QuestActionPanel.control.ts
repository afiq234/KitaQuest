import { useState } from "react";
import { useLocation } from "react-router";
import type { QuestDetail, VoteDirection } from "@/domain";
import { useQuestActionAbstraction } from "./QuestActionPanel.abstraction";

export type ActionDialog = "apply" | "submit" | "complete" | null;

/** C — dialog state, form fields and the handlers that call the mutations. */
export function useQuestActionControl(quest: QuestDetail) {
  const { account, role, actions, mutations } = useQuestActionAbstraction(quest);
  const location = useLocation();
  const [dialog, setDialog] = useState<ActionDialog>(null);
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [image, setImage] = useState("");
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState("");

  const open = (d: ActionDialog) => {
    for (const m of [mutations.apply, mutations.submitProof, mutations.complete]) m.reset();
    setDialog(d);
  };
  const close = () => setDialog(null);
  const done = { onSuccess: close };

  return {
    quest,
    signedIn: account !== null,
    returnTo: location.pathname,
    role,
    can: {
      apply: actions.includes("apply"),
      submit: actions.includes("submit"),
      complete: actions.includes("complete"),
      cancel: actions.includes("cancel"),
    },
    dialog,
    open,
    close,
    apply: {
      message,
      setMessage,
      run: () => mutations.apply.mutate(message, done),
      pending: mutations.apply.isPending,
      error: mutations.apply.error,
    },
    submit: {
      note,
      setNote,
      image,
      setImage,
      run: () => mutations.submitProof.mutate({ note, image }, done),
      pending: mutations.submitProof.isPending,
      error: mutations.submitProof.error,
    },
    complete: {
      rating,
      setRating,
      review,
      setReview,
      run: () => mutations.complete.mutate({ rating, review }, done),
      pending: mutations.complete.isPending,
      error: mutations.complete.error,
    },
    cancel: { run: () => mutations.cancel.mutate(), pending: mutations.cancel.isPending, error: mutations.cancel.error },
    vote: {
      mine: quest.votes.mine,
      score: quest.votes.score,
      run: (clicked: VoteDirection) => mutations.vote.mutate({ current: quest.votes.mine, clicked }),
      pending: mutations.vote.isPending,
      error: mutations.vote.error,
    },
  };
}

export type QuestActionPanelProps = ReturnType<typeof useQuestActionControl>;
