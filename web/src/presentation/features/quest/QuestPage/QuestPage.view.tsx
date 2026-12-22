import { Badge, Box, Card, DataList, Flex, Grid, Heading, Link, Separator, Tabs, Text } from "@radix-ui/themes";
import { ChevronRightIcon } from "@radix-ui/react-icons";
import { RANK_TITLE } from "@/domain";
import { to } from "../../../routes";
import { formatDate, timeAgo, timeLeft } from "../../../shared/lib/format";
import { DifficultyBadge, EmptyState, ErrorCallout, LoadingRows, ModerationBadge, PersonLink, QuestThumb, RewardPrice, RouterLink, StatusBadge } from "../../../shared/ui";
import { ApplicantsPanel } from "../components/ApplicantsPanel";
import { QuestActionPanel } from "../components/QuestActionPanel";
import { QuestionsPanel } from "../components/QuestionsPanel";
import type { QuestViewModel } from "./QuestPage.presenter";

export function QuestPageView({ quest, loading, error, retry, notFound, typeLabel, moderationNotice, viewerIsAdmin }: QuestViewModel) {
  if (loading) return <LoadingRows count={2} height={280} />;
  if (error) return <ErrorCallout error={error} onRetry={retry} />;
  if (notFound || !quest)
    return <EmptyState title="Quest not found" description="It may have been removed or is still waiting for approval." />;

  return (
    <Flex direction="column" gap="5">
      {/* breadcrumb */}
      <Flex align="center" gap="1" wrap="wrap" asChild>
        <nav aria-label="Breadcrumb">
          <RouterLink to={to.home()} size="1" color="gray">
            Home
          </RouterLink>
          <ChevronRightIcon color="gray" />
          {quest.category ? (
            <RouterLink to={to.category(quest.category.slug)} size="1" color="gray">
              {quest.category.name}
            </RouterLink>
          ) : (
            <Text size="1" color="gray">
              Uncategorised
            </Text>
          )}
          <ChevronRightIcon color="gray" />
          <Text size="1" color="gray" truncate>
            {quest.title}
          </Text>
        </nav>
      </Flex>

      {moderationNotice && (
        <Card size="2" className={`moderation-notice moderation-${moderationNotice.status}`}>
          <Flex direction="column" gap="1">
            <Flex gap="2" align="center">
              <ModerationBadge status={moderationNotice.status} />
              <Text size="2" weight="bold">
                {moderationNotice.status === "pending" ? "Only you can see this listing until an admin approves it." : "This listing was not approved."}
              </Text>
            </Flex>
            {moderationNotice.reason && <Text size="2">Reason: {moderationNotice.reason}</Text>}
            {moderationNotice.flags.length > 0 && (
              <Text size="1" color="gray">
                Automated screening flagged: {moderationNotice.flags.join(", ")}
              </Text>
            )}
            {viewerIsAdmin && (
              <RouterLink to={to.admin()} size="2">
                Review in the admin queue
              </RouterLink>
            )}
          </Flex>
        </Card>
      )}

      <Grid columns={{ initial: "1", md: "5fr 6fr" }} gap="6">
        <Box>
          <QuestThumb type={quest.type} size="fill" emoji={quest.category?.emoji} />
        </Box>

        <Flex direction="column" gap="4">
          <Heading size="7">{quest.title}</Heading>
          <Flex gap="2" wrap="wrap">
            <StatusBadge status={quest.status} />
            <DifficultyBadge difficulty={quest.difficulty} />
            <Badge variant="outline" color="gray">
              {typeLabel}
            </Badge>
          </Flex>

          <Card size="2" variant="surface">
            <Text size="1" color="gray" as="p" mb="2">
              Quest giver
            </Text>
            <PersonLink person={quest.giver} size="3" />
          </Card>

          <Separator size="4" />
          <Flex direction="column" gap="1">
            <Text size="2" color="gray">
              Reward
            </Text>
            <RewardPrice rewards={quest.rewards} size="lg" />
          </Flex>

          <QuestActionPanel quest={quest} />

          <Separator size="4" />
          <DataList.Root size="2">
            <DataList.Item>
              <DataList.Label>Location</DataList.Label>
              <DataList.Value>{quest.location ?? "Not specified"}</DataList.Value>
            </DataList.Item>
            <DataList.Item>
              <DataList.Label>Deadline</DataList.Label>
              <DataList.Value>{quest.deadline ? `${formatDate(quest.deadline)} (${timeLeft(quest.deadline)})` : "No deadline"}</DataList.Value>
            </DataList.Item>
            <DataList.Item>
              <DataList.Label>Difficulty</DataList.Label>
              <DataList.Value>
                {quest.difficulty} · {RANK_TITLE[quest.difficulty]}
              </DataList.Value>
            </DataList.Item>
            <DataList.Item>
              <DataList.Label>Posted</DataList.Label>
              <DataList.Value>{timeAgo(quest.createdAt)}</DataList.Value>
            </DataList.Item>
            {quest.assignee && (
              <DataList.Item>
                <DataList.Label>Adventurer</DataList.Label>
                <DataList.Value>
                  <PersonLink person={quest.assignee} size="1" showStats={false} />
                </DataList.Value>
              </DataList.Item>
            )}
          </DataList.Root>
        </Flex>
      </Grid>

      <Tabs.Root defaultValue="description">
        <Tabs.List>
          <Tabs.Trigger value="description">Description</Tabs.Trigger>
          <Tabs.Trigger value="applicants">Applicants ({quest.applications.length})</Tabs.Trigger>
          <Tabs.Trigger value="questions">Questions ({quest.comments.length})</Tabs.Trigger>
        </Tabs.List>
        <Box pt="4">
          <Tabs.Content value="description">
            <Flex direction="column" gap="4">
              <Text as="p" size="3" style={{ whiteSpace: "pre-wrap" }}>
                {quest.description}
              </Text>
              {quest.submission && (
                <Card size="2">
                  <Text size="2" weight="bold" as="p" mb="1">
                    Proof submitted {timeAgo(quest.submission.createdAt)}
                  </Text>
                  <Text size="2" as="p">
                    {quest.submission.note}
                  </Text>
                  {quest.submission.image && /^https?:\/\//.test(quest.submission.image) && (
                    <Link href={quest.submission.image} size="2" target="_blank" rel="noreferrer noopener">
                      View photo
                    </Link>
                  )}
                </Card>
              )}
              {quest.completion && (
                <Card size="2" className="completion-card">
                  <Text size="2" weight="bold" as="p" mb="1">
                    Completed · {"★".repeat(quest.completion.rating)}
                    {"☆".repeat(5 - quest.completion.rating)}
                  </Text>
                  {quest.completion.review && (
                    <Text size="2" as="p">
                      “{quest.completion.review}”
                    </Text>
                  )}
                  <Text size="1" color="gray">
                    {quest.completion.adventurer.name} earned {quest.completion.rewards.xp} XP · {timeAgo(quest.completion.createdAt)}
                  </Text>
                </Card>
              )}
            </Flex>
          </Tabs.Content>
          <Tabs.Content value="applicants">
            <ApplicantsPanel quest={quest} />
          </Tabs.Content>
          <Tabs.Content value="questions">
            <QuestionsPanel quest={quest} />
          </Tabs.Content>
        </Box>
      </Tabs.Root>
    </Flex>
  );
}
