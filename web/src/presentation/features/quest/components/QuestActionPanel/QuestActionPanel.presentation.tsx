import { AlertDialog, Button, Callout, Dialog, Flex, IconButton, SegmentedControl, Text, TextArea, TextField, Tooltip } from "@radix-ui/themes";
import { InfoCircledIcon, ThickArrowDownIcon, ThickArrowUpIcon } from "@radix-ui/react-icons";
import { Link } from "react-router";
import { to } from "../../../../routes";
import { FormError } from "../../../../shared/ui";
import type { QuestActionPanelProps } from "./QuestActionPanel.control";

const ROLE_NOTE: Partial<Record<QuestActionPanelProps["role"], string>> = {
  giver: "This is your quest.",
  assignee: "You're the assigned adventurer.",
  applicant: "You applied — the quest giver will choose an adventurer.",
};

/** P — the "Buy It Now" box: primary actions + their dialogs. */
export function QuestActionPanelPresentation(p: QuestActionPanelProps) {
  const { quest, can } = p;
  const note = ROLE_NOTE[p.role];
  const anyAction = can.apply || can.submit || can.complete || can.cancel;

  return (
    <Flex direction="column" gap="3">
      {note && (
        <Callout.Root size="1" color="blue" variant="surface">
          <Callout.Icon>
            <InfoCircledIcon />
          </Callout.Icon>
          <Callout.Text>{note}</Callout.Text>
        </Callout.Root>
      )}

      {!p.signedIn && quest.status === "open" && (
        <>
          <Button asChild size="3" radius="full">
            <Link to={to.login(p.returnTo)}>Sign in to apply</Link>
          </Button>
          <Button asChild size="3" radius="full" variant="outline">
            <Link to={to.register(p.returnTo)}>Create an account</Link>
          </Button>
        </>
      )}

      {can.apply && (
        <Button size="3" radius="full" onClick={() => p.open("apply")}>
          Apply for this quest
        </Button>
      )}
      {can.submit && (
        <Button size="3" radius="full" onClick={() => p.open("submit")}>
          Submit proof of completion
        </Button>
      )}
      {can.complete && (
        <Button size="3" radius="full" color="green" onClick={() => p.open("complete")}>
          Confirm completion & rate
        </Button>
      )}
      {can.cancel && (
        <AlertDialog.Root>
          <AlertDialog.Trigger>
            <Button size="3" radius="full" variant="outline" color="red" loading={p.cancel.pending}>
              Cancel quest
            </Button>
          </AlertDialog.Trigger>
          <AlertDialog.Content maxWidth="420px">
            <AlertDialog.Title>Cancel this quest?</AlertDialog.Title>
            <AlertDialog.Description size="2">It will be closed for everyone. This can't be undone.</AlertDialog.Description>
            <Flex gap="3" mt="4" justify="end">
              <AlertDialog.Cancel>
                <Button variant="soft" color="gray">
                  Keep it
                </Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action>
                <Button color="red" onClick={p.cancel.run}>
                  Cancel quest
                </Button>
              </AlertDialog.Action>
            </Flex>
          </AlertDialog.Content>
        </AlertDialog.Root>
      )}
      <FormError error={p.cancel.error} />

      {!anyAction && p.signedIn && !note && (
        <Text size="2" color="gray">
          This quest isn't taking applications right now.
        </Text>
      )}

      {/* votes */}
      <Flex align="center" gap="2">
        <Text size="2" color="gray">
          Useful listing?
        </Text>
        <Tooltip content={p.signedIn ? "Upvote" : "Sign in to vote"}>
          <IconButton
            size="1"
            variant={p.vote.mine === 1 ? "solid" : "soft"}
            disabled={!p.signedIn || p.vote.pending}
            onClick={() => p.vote.run(1)}
            aria-label="Upvote"
          >
            <ThickArrowUpIcon />
          </IconButton>
        </Tooltip>
        <Text size="2" weight="bold">
          {p.vote.score}
        </Text>
        <Tooltip content={p.signedIn ? "Downvote" : "Sign in to vote"}>
          <IconButton
            size="1"
            color="gray"
            variant={p.vote.mine === -1 ? "solid" : "soft"}
            disabled={!p.signedIn || p.vote.pending}
            onClick={() => p.vote.run(-1)}
            aria-label="Downvote"
          >
            <ThickArrowDownIcon />
          </IconButton>
        </Tooltip>
      </Flex>
      <FormError error={p.vote.error} />

      {/* dialogs */}
      <Dialog.Root open={p.dialog === "apply"} onOpenChange={(o) => !o && p.close()}>
        <Dialog.Content maxWidth="480px">
          <Dialog.Title>Apply for “{quest.title}”</Dialog.Title>
          <Dialog.Description size="2" mb="3">
            Tell {quest.giver.name} why you're a good fit and when you're available.
          </Dialog.Description>
          <Flex direction="column" gap="3">
            <TextArea rows={4} placeholder="Hi! I can help this weekend…" value={p.apply.message} onChange={(e) => p.apply.setMessage(e.target.value)} />
            <FormError error={p.apply.error} />
            <Flex gap="3" justify="end">
              <Dialog.Close>
                <Button variant="soft" color="gray">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button loading={p.apply.pending} onClick={p.apply.run}>
                Send application
              </Button>
            </Flex>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>

      <Dialog.Root open={p.dialog === "submit"} onOpenChange={(o) => !o && p.close()}>
        <Dialog.Content maxWidth="480px">
          <Dialog.Title>Submit proof</Dialog.Title>
          <Dialog.Description size="2" mb="3">
            Describe what you did. The quest giver confirms before rewards are granted.
          </Dialog.Description>
          <Flex direction="column" gap="3">
            <TextArea rows={4} placeholder="Carried the sofa up, all good!" value={p.submit.note} onChange={(e) => p.submit.setNote(e.target.value)} />
            <TextField.Root placeholder="Photo link (optional)" value={p.submit.image} onChange={(e) => p.submit.setImage(e.target.value)} />
            <FormError error={p.submit.error} />
            <Flex gap="3" justify="end">
              <Dialog.Close>
                <Button variant="soft" color="gray">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button loading={p.submit.pending} onClick={p.submit.run}>
                Submit
              </Button>
            </Flex>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>

      <Dialog.Root open={p.dialog === "complete"} onOpenChange={(o) => !o && p.close()}>
        <Dialog.Content maxWidth="480px">
          <Dialog.Title>Confirm completion</Dialog.Title>
          <Dialog.Description size="2" mb="3">
            {quest.assignee?.name ?? "The adventurer"} receives {quest.rewards.xp} XP and {quest.rewards.rep} reputation.
          </Dialog.Description>
          <Flex direction="column" gap="3">
            <Text size="2" weight="medium">
              Rating
            </Text>
            <SegmentedControl.Root value={String(p.complete.rating)} onValueChange={(v) => p.complete.setRating(Number(v))}>
              {[1, 2, 3, 4, 5].map((n) => (
                <SegmentedControl.Item key={n} value={String(n)}>
                  {"★".repeat(n)}
                </SegmentedControl.Item>
              ))}
            </SegmentedControl.Root>
            <TextArea rows={3} placeholder="Leave a short review (optional)" value={p.complete.review} onChange={(e) => p.complete.setReview(e.target.value)} />
            <FormError error={p.complete.error} />
            <Flex gap="3" justify="end">
              <Dialog.Close>
                <Button variant="soft" color="gray">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button color="green" loading={p.complete.pending} onClick={p.complete.run}>
                Confirm & grant rewards
              </Button>
            </Flex>
          </Flex>
        </Dialog.Content>
      </Dialog.Root>
    </Flex>
  );
}
