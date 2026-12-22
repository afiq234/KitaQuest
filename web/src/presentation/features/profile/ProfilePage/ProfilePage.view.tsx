import { Avatar, Badge, Box, Card, Flex, Grid, Heading, Progress, Table, Text } from "@radix-ui/themes";
import { to } from "../../../routes";
import { formatDate, formatMoney, initials } from "../../../shared/lib/format";
import { QuestRow } from "../../../shared/quest";
import { EmptyState, ErrorCallout, LoadingRows, RouterLink } from "../../../shared/ui";
import type { ProfileViewModel } from "./ProfilePage.presenter";

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <Flex direction="column">
    <Text size="5" weight="bold">
      {value}
    </Text>
    <Text size="1" color="gray">
      {label}
    </Text>
  </Flex>
);

export function ProfilePageView({ adventurer: a, rankTitle, isMe, loading, error, listings, listingsLoading }: ProfileViewModel) {
  if (loading) return <LoadingRows count={2} height={200} />;
  if (error) return <ErrorCallout error={error} />;
  if (!a) return <EmptyState title="Adventurer not found" />;

  return (
    <Flex direction="column" gap="5">
      <Card size="4">
        <Flex gap="5" align={{ initial: "start", sm: "center" }} direction={{ initial: "column", sm: "row" }}>
          <Avatar size="7" radius="full" src={a.picture} fallback={initials(a.name)} />
          <Flex direction="column" gap="2" flexGrow="1">
            <Flex gap="2" align="center" wrap="wrap">
              <Heading size="7">{a.name}</Heading>
              <Badge size="2" color="amber">
                Rank {a.progress.rank} · {rankTitle}
              </Badge>
              {isMe && <Badge size="2">You</Badge>}
            </Flex>
            {a.about && <Text color="gray">{a.about}</Text>}
            <Box maxWidth="360px">
              <Text size="1" color="gray">
                Level {a.progress.level} · {a.progress.xp.toLocaleString()} XP · {a.progress.xpToNext.toLocaleString()} XP to next level
              </Text>
              <Progress value={Math.round(a.progress.fraction * 100)} mt="1" />
            </Box>
          </Flex>
          <Grid columns="2" gap="4">
            <Stat label="Reputation" value={a.reputation} />
            <Stat label="Avg. rating" value={a.averageRating === null ? "—" : `${a.averageRating.toFixed(1)} ★`} />
            <Stat label="Completed" value={a.questsCompleted} />
            <Stat label="Posted" value={a.questsPosted} />
          </Grid>
        </Flex>
        {a.earnings.length > 0 && (
          <Text size="2" color="gray" as="p" mt="4">
            Rewards earned: {a.earnings.map(formatMoney).join(" · ")}
          </Text>
        )}
      </Card>

      <Box>
        <Heading size="5" mb="3">
          Active listings by {a.name}
        </Heading>
        {listingsLoading ? (
          <LoadingRows count={2} />
        ) : listings.length === 0 ? (
          <Text color="gray" size="2">
            No active listings.
          </Text>
        ) : (
          <Flex direction="column" gap="3">
            {listings.map((q) => (
              <QuestRow key={q.ref.slug} quest={q} />
            ))}
          </Flex>
        )}
      </Box>

      <Box>
        <Heading size="5" mb="3">
          Recent feedback
        </Heading>
        {a.recentCompletions.length === 0 ? (
          <Text color="gray" size="2">
            No completed quests yet.
          </Text>
        ) : (
          <Table.Root variant="surface">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeaderCell>Quest</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Rating</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Reward</Table.ColumnHeaderCell>
                <Table.ColumnHeaderCell>Date</Table.ColumnHeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {a.recentCompletions.map((c, i) => (
                <Table.Row key={i}>
                  <Table.RowHeaderCell>{c.ref ? <RouterLink to={to.quest(c.ref)}>{c.title}</RouterLink> : c.title}</Table.RowHeaderCell>
                  <Table.Cell>{"★".repeat(c.rating)}</Table.Cell>
                  <Table.Cell>
                    {c.xp} XP{c.money ? ` · ${formatMoney(c.money)}` : ""}
                  </Table.Cell>
                  <Table.Cell>{formatDate(c.completedAt)}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        )}
      </Box>
    </Flex>
  );
}
