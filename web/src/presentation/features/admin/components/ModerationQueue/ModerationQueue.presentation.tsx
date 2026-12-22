import { Badge, Button, Dialog, Flex, Text, TextArea } from "@radix-ui/themes";
import { CheckIcon, Cross2Icon } from "@radix-ui/react-icons";
import { formatDate } from "../../../../shared/lib/format";
import { QuestRow } from "../../../../shared/quest";
import { EmptyState, ErrorCallout, FormError, LoadingRows } from "../../../../shared/ui";
import type { ModerationQueueProps } from "./ModerationQueue.control";

const QUICK_REASONS = ["Adult or sexual content", "Political content", "Inappropriate or unsafe", "Spam or scam", "Not a real-life quest"];

export function ModerationQueuePresentation({ status, items, loading, error, retry, isBusy, approve, approveError, rejectDialog }: ModerationQueueProps) {
  if (error) return <ErrorCallout error={error} onRetry={retry} />;
  if (loading) return <LoadingRows count={3} />;
  if (items.length === 0)
    return <EmptyState title={status === "pending" ? "All caught up" : `No ${status} listings`} description={status === "pending" ? "No listings are waiting for review." : undefined} />;

  return (
    <Flex direction="column" gap="3">
      <FormError error={approveError} />
      {items.map(({ quest, moderation }) => (
        <QuestRow
          key={quest.ref.giverId + quest.ref.slug}
          quest={quest}
          aside={
            <Flex direction="column" gap="2" mt="2">
              {moderation.flags.length > 0 && (
                <Flex gap="1" wrap="wrap">
                  {moderation.flags.map((f) => (
                    <Badge key={f} color="red" variant="soft">
                      ⚑ {f}
                    </Badge>
                  ))}
                </Flex>
              )}
              {moderation.reviewedBy && (
                <Text size="1" color="gray">
                  {moderation.status === "approved" ? "Approved" : "Rejected"} by {moderation.reviewedBy}
                  {moderation.reviewedAt ? ` · ${formatDate(moderation.reviewedAt)}` : ""}
                </Text>
              )}
              {status !== "approved" && (
                <Button size="2" color="green" radius="full" loading={isBusy(quest.ref)} onClick={() => approve(quest.ref)}>
                  <CheckIcon /> Approve
                </Button>
              )}
              {status !== "rejected" && (
                <Button size="2" color="red" variant="soft" radius="full" disabled={isBusy(quest.ref)} onClick={() => rejectDialog.open(quest)}>
                  <Cross2Icon /> {status === "approved" ? "Take down" : "Reject"}
                </Button>
              )}
            </Flex>
          }
        />
      ))}

      <Dialog.Root open={rejectDialog.quest !== null} onOpenChange={(o) => !o && rejectDialog.close()}>
        <Dialog.Content maxWidth="480px">
          <Dialog.Title>Reject listing</Dialog.Title>
          <Dialog.Description size="2" mb="3">
            “{rejectDialog.quest?.title}” — the quest giver will see your reason.
          </Dialog.Description>
          <Flex direction="column" gap="3">
            <Flex gap="2" wrap="wrap">
              {QUICK_REASONS.map((r) => (
                <Button key={r} size="1" variant={rejectDialog.reason === r ? "solid" : "outline"} color="gray" onClick={() => rejectDialog.setReason(r)}>
                  {r}
                </Button>
              ))}
            </Flex>
            <TextArea rows={3} placeholder="Reason" value={rejectDialog.reason} onChange={(e) => rejectDialog.setReason(e.target.value)} />
            <FormError error={rejectDialog.error} />
            <Flex gap="3" justify="end">
              <Dialog.Close>
                <Button variant="soft" color="gray">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button color="red" loading={rejectDialog.pending} onClick={rejectDialog.confirm}>
                Reject listing
              </Button>
            </Flex>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>
    </Flex>
  );
}
