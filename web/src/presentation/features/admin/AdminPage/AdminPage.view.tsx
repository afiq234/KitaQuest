import { Badge, Box, Callout, Flex, Heading, Tabs, Text } from "@radix-ui/themes";
import { LightningBoltIcon } from "@radix-ui/react-icons";
import { ErrorCallout, LoadingRows } from "../../../shared/ui";
import { AccountsTable } from "../components/AccountsTable";
import { ModerationQueue } from "../components/ModerationQueue";
import type { AdminViewModel } from "./AdminPage.presenter";

export function AdminPageView({ tab, setTab, counts, accounts, accountsLoading, accountsError }: AdminViewModel) {
  return (
    <Flex direction="column" gap="5">
      <Box>
        <Heading size="7">Admin · Moderation</Heading>
        <Text color="gray" size="2">
          Decide which listings can go live. New quests stay hidden until approved.
        </Text>
      </Box>
      <Callout.Root variant="surface" color="gray">
        <Callout.Icon>
          <LightningBoltIcon />
        </Callout.Icon>
        <Callout.Text>
          Listings are pre-screened automatically for adult, political and inappropriate content. Flags are shown on each listing; clear adult
          content is rejected before it reaches this queue.
        </Callout.Text>
      </Callout.Root>

      <Tabs.Root value={tab} onValueChange={setTab}>
        <Tabs.List>
          <Tabs.Trigger value="pending">
            Pending{" "}
            <Badge ml="2" color="amber" radius="full">
              {counts.pending}
            </Badge>
          </Tabs.Trigger>
          <Tabs.Trigger value="approved">Approved ({counts.approved})</Tabs.Trigger>
          <Tabs.Trigger value="rejected">Rejected ({counts.rejected})</Tabs.Trigger>
          <Tabs.Trigger value="accounts">Accounts ({accounts.length})</Tabs.Trigger>
        </Tabs.List>
        <Box pt="4">
          {tab === "accounts" ? (
            accountsError ? (
              <ErrorCallout error={accountsError} />
            ) : accountsLoading ? (
              <LoadingRows count={2} height={60} />
            ) : (
              <AccountsTable accounts={accounts} />
            )
          ) : (
            <ModerationQueue status={tab} />
          )}
        </Box>
      </Tabs.Root>
    </Flex>
  );
}
