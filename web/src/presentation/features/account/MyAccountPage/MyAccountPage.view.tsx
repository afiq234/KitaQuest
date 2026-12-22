import { Box, Button, Card, Flex, Grid, Heading, Tabs, Text } from "@radix-ui/themes";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { QuestSummary } from "@/domain";
import { to } from "../../../routes";
import { formatDate } from "../../../shared/lib/format";
import { QuestRow } from "../../../shared/quest";
import { EmptyState, ErrorCallout, LoadingRows, RouterLink } from "../../../shared/ui";
import type { MyAccountViewModel } from "./MyAccountPage.presenter";

function QuestList({ state, empty }: { state: { items: QuestSummary[]; loading: boolean; error: unknown }; empty: ReactNode }) {
  if (state.error) return <ErrorCallout error={state.error} />;
  if (state.loading) return <LoadingRows count={3} />;
  if (state.items.length === 0) return <>{empty}</>;
  return (
    <Flex direction="column" gap="3">
      {state.items.map((q) => (
        <QuestRow key={q.ref.giverId + q.ref.slug} quest={q} />
      ))}
    </Flex>
  );
}

const Stat = ({ label, value }: { label: string; value: number }) => (
  <Card size="2">
    <Text size="1" color="gray" as="p">
      {label}
    </Text>
    <Text size="6" weight="bold">
      {value}
    </Text>
  </Card>
);

export function MyAccountPageView({ account, tab, setTab, listings, jobs, summary }: MyAccountViewModel) {
  return (
    <Flex direction="column" gap="5">
      <Flex justify="between" align={{ initial: "start", sm: "end" }} direction={{ initial: "column", sm: "row" }} gap="3">
        <Box>
          <Heading size="7">My KitaQuest</Heading>
          <Text color="gray" size="2">
            @{account.username} · member since {formatDate(account.createdAt)} ·{" "}
            <RouterLink to={to.profile(account.personId)}>View public profile</RouterLink>
          </Text>
        </Box>
        <Button asChild radius="full">
          <Link to={to.post()}>Post a quest</Link>
        </Button>
      </Flex>

      <Grid columns={{ initial: "2", sm: "4" }} gap="3">
        <Stat label="Live listings" value={summary.live} />
        <Stat label="Awaiting approval" value={summary.pending} />
        <Stat label="Rejected" value={summary.rejected} />
        <Stat label="My jobs" value={jobs.items.length} />
      </Grid>

      <Tabs.Root value={tab} onValueChange={setTab}>
        <Tabs.List>
          <Tabs.Trigger value="listings">My listings ({listings.items.length})</Tabs.Trigger>
          <Tabs.Trigger value="jobs">My jobs ({jobs.items.length})</Tabs.Trigger>
        </Tabs.List>
        <Box pt="4">
          <Tabs.Content value="listings">
            <QuestList
              state={listings}
              empty={
                <EmptyState
                  title="You haven't posted any quests"
                  action={
                    <Button asChild radius="full">
                      <Link to={to.post()}>Post your first quest</Link>
                    </Button>
                  }
                />
              }
            />
          </Tabs.Content>
          <Tabs.Content value="jobs">
            <QuestList
              state={jobs}
              empty={
                <EmptyState
                  title="No jobs yet"
                  description="Quests you're chosen for appear here."
                  action={
                    <Button asChild radius="full">
                      <Link to={to.search({ status: "open" })}>Find a quest</Link>
                    </Button>
                  }
                />
              }
            />
          </Tabs.Content>
        </Box>
      </Tabs.Root>
    </Flex>
  );
}
