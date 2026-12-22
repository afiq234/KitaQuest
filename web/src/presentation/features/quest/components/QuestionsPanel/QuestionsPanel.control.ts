import { useMemo, useState } from "react";
import { useLocation } from "react-router";
import type { QuestComment, QuestDetail } from "@/domain";
import { useQuestionsAbstraction } from "./QuestionsPanel.abstraction";

export interface ThreadNode {
  comment: QuestComment;
  replies: QuestComment[];
}

/** C — threads the comments (question → answers), and drives the composer. */
export function useQuestionsControl(quest: QuestDetail) {
  const { comments, signedIn, comment } = useQuestionsAbstraction(quest);
  const location = useLocation();
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<QuestComment | null>(null);

  const threads = useMemo<ThreadNode[]>(() => {
    const byId = new Map(comments.map((c) => [c.id, c]));
    const rootOf = (c: QuestComment): QuestComment => {
      let current = c;
      const seen = new Set<string>();
      while (current.parentId && byId.has(current.parentId) && !seen.has(current.id)) {
        seen.add(current.id);
        current = byId.get(current.parentId)!;
      }
      return current;
    };
    const nodes = new Map<string, ThreadNode>();
    for (const c of comments) {
      const root = rootOf(c);
      if (!nodes.has(root.id)) nodes.set(root.id, { comment: root, replies: [] });
      if (root.id !== c.id) nodes.get(root.id)!.replies.push(c);
    }
    return [...nodes.values()];
  }, [comments]);

  return {
    threads,
    giverId: quest.giver.id,
    signedIn,
    returnTo: location.pathname,
    text,
    setText,
    replyTo,
    startReply: (c: QuestComment) => setReplyTo(c),
    cancelReply: () => setReplyTo(null),
    send: () =>
      comment.mutate(
        { content: text, parentId: replyTo?.id },
        {
          onSuccess: () => {
            setText("");
            setReplyTo(null);
          },
        },
      ),
    sending: comment.isPending,
    error: comment.error,
  };
}

export type QuestionsPanelProps = ReturnType<typeof useQuestionsControl>;
