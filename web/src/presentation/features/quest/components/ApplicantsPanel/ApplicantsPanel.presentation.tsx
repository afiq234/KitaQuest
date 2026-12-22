import { Badge, Button, Card, Flex, Text } from "@radix-ui/themes";
import { timeAgo } from "../../../../shared/lib/format";
import { FormError, PersonLink } from "../../../../shared/ui";
import type { ApplicantsPanelProps } from "./ApplicantsPanel.control";

export function ApplicantsPanelPresentation({ applications, assigneeId, canAssign, showMessages, choose, choosingId, error }: ApplicantsPanelProps) {
  if (applications.length === 0)
    return (
      <Text size="2" color="gray">
        No one has applied yet.
      </Text>
    );
  return (
    <Flex direction="column" gap="3">
      <FormError error={error} />
      {applications.map((a) => (
        <Card key={a.id} size="2">
          <Flex justify="between" align="start" gap="3" wrap="wrap">
            <Flex direction="column" gap="2" minWidth="0" flexGrow="1">
              <PersonLink person={a.author} />
              {showMessages && a.message && <Text size="2">{a.message}</Text>}
              <Text size="1" color="gray">
                Applied {timeAgo(a.createdAt)}
              </Text>
            </Flex>
            {assigneeId === a.author.id ? (
              <Badge color="blue" size="2">
                Assigned
              </Badge>
            ) : (
              canAssign && (
                <Button radius="full" loading={choosingId === a.author.id} disabled={choosingId !== null} onClick={() => choose(a.author.id)}>
                  Choose
                </Button>
              )
            )}
          </Flex>
        </Card>
      ))}
    </Flex>
  );
}
