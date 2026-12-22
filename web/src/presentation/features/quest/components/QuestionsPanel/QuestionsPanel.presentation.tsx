import { Badge, Box, Button, Card, Flex, Text, TextArea } from "@radix-ui/themes";
import type { QuestComment } from "@/domain";
import { to } from "../../../../routes";
import { timeAgo } from "../../../../shared/lib/format";
import { FormError, PersonLink, RouterLink } from "../../../../shared/ui";
import type { QuestionsPanelProps } from "./QuestionsPanel.control";

function CommentItem({ c, giverId, onReply }: { c: QuestComment; giverId: string; onReply?: () => void }) {
  return (
    <Flex direction="column" gap="1">
      <Flex align="center" gap="2" wrap="wrap">
        <PersonLink person={c.author} size="1" showStats={false} />
        {c.author.id === giverId && (
          <Badge size="1" color="blue">
            Quest giver
          </Badge>
        )}
        <Text size="1" color="gray">
          {timeAgo(c.createdAt)}
        </Text>
      </Flex>
      <Text size="2" style={{ whiteSpace: "pre-wrap" }}>
        {c.content}
      </Text>
      {onReply && (
        <Box>
          <Button size="1" variant="ghost" onClick={onReply}>
            Reply
          </Button>
        </Box>
      )}
    </Flex>
  );
}

export function QuestionsPanelPresentation(p: QuestionsPanelProps) {
  return (
    <Flex direction="column" gap="4">
      {p.signedIn ? (
        <Card size="2">
          <Flex direction="column" gap="2">
            {p.replyTo && (
              <Flex justify="between" align="center">
                <Text size="1" color="gray">
                  Replying to {p.replyTo.author.name}
                </Text>
                <Button size="1" variant="ghost" color="gray" onClick={p.cancelReply}>
                  Cancel reply
                </Button>
              </Flex>
            )}
            <TextArea placeholder="Ask the quest giver a question…" value={p.text} onChange={(e) => p.setText(e.target.value)} rows={3} />
            <FormError error={p.error} />
            <Flex justify="end">
              <Button radius="full" loading={p.sending} onClick={p.send}>
                {p.replyTo ? "Post reply" : "Ask question"}
              </Button>
            </Flex>
          </Flex>
        </Card>
      ) : (
        <Text size="2" color="gray">
          <RouterLink to={to.login(p.returnTo)}>Sign in</RouterLink> to ask a question.
        </Text>
      )}

      {p.threads.length === 0 ? (
        <Text size="2" color="gray">
          No questions yet.
        </Text>
      ) : (
        p.threads.map(({ comment, replies }) => (
          <Card key={comment.id} size="2" variant="surface">
            <CommentItem c={comment} giverId={p.giverId} onReply={p.signedIn ? () => p.startReply(comment) : undefined} />
            {replies.length > 0 && (
              <Flex direction="column" gap="3" mt="3" pl="4" className="reply-list">
                {replies.map((r) => (
                  <CommentItem key={r.id} c={r} giverId={p.giverId} />
                ))}
              </Flex>
            )}
          </Card>
        ))
      )}
    </Flex>
  );
}
