import { Avatar, Badge, Box, Card, Flex, Heading, ScrollArea, Separator, Skeleton, Text } from "@radix-ui/themes";
import { ChatBubbleIcon } from "@radix-ui/react-icons";
import { Fragment } from "react";
import type { Activity, ActivityType } from "@/domain";
import { to } from "../../../routes";
import { initials, timeAgo } from "../../../shared/lib/format";
import { ErrorCallout, RouterLink } from "../../../shared/ui";

type BadgeColor = "blue" | "amber" | "violet" | "cyan" | "green" | "gray";

const VERB: Record<ActivityType, { label: string; text: string; color: BadgeColor }> = {
  quest_posted: { label: "Posted", text: "posted a new quest", color: "blue" },
  quest_applied: { label: "Applied", text: "applied for", color: "amber" },
  quest_assigned: { label: "Accepted", text: "took on", color: "violet" },
  quest_submitted: { label: "Submitted", text: "submitted proof for", color: "cyan" },
  quest_completed: { label: "Completed", text: "completed", color: "green" },
  comment: { label: "Comment", text: "commented on", color: "gray" },
};

function ActivityRow({ item }: { item: Activity }) {
  const verb = VERB[item.type];
  return (
    <Flex gap="3" align="start" py="2">
      <Avatar size="2" radius="full" src={item.actor.picture} fallback={initials(item.actor.name)} />
      <Box minWidth="0" flexGrow="1">
        <Text as="p" size="2">
          <RouterLink to={to.profile(item.actor.id)} weight="medium">
            {item.actor.name}
          </RouterLink>{" "}
          <Text color="gray">{verb.text}</Text>{" "}
          {item.quest.ref ? (
            <RouterLink to={to.quest(item.quest.ref)} weight="medium">
              {item.quest.title}
            </RouterLink>
          ) : (
            <Text weight="medium">{item.quest.title}</Text>
          )}
        </Text>
        <Flex gap="2" align="center" mt="1">
          <Badge size="1" color={verb.color} variant="soft">
            {verb.label}
          </Badge>
          {item.xp !== undefined && (
            <Badge size="1" color="green" variant="outline">
              +{item.xp} XP
            </Badge>
          )}
          <Text size="1" color="gray">
            Lv {item.actor.level} · {timeAgo(item.at)}
          </Text>
        </Flex>
      </Box>
    </Flex>
  );
}

interface Props {
  items: Activity[];
  loading: boolean;
  error: Error | null;
  retry: () => void;
}

/** "Guild forum" card: a live feed of what adventurers are doing on their quests. */
export function ActivityFeed({ items, loading, error, retry }: Props) {
  return (
    <Card size="3">
      <Flex justify="between" align="center" gap="2" wrap="wrap" mb="2">
        <Flex align="center" gap="2">
          <ChatBubbleIcon />
          <Heading size="5">Guild forum</Heading>
        </Flex>
        <Text size="1" color="gray">
          Latest quest updates from adventurers
        </Text>
      </Flex>
      {error ? (
        <ErrorCallout error={error} onRetry={retry} />
      ) : loading ? (
        <Flex direction="column" gap="3" py="2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} height="44px" />
          ))}
        </Flex>
      ) : items.length === 0 ? (
        <Text as="p" size="2" color="gray" align="center" my="4">
          It's quiet in the guild. Quest updates appear here as adventurers post, apply and complete quests.
        </Text>
      ) : (
        <ScrollArea type="auto" scrollbars="vertical" style={{ maxHeight: 360 }}>
          <Box pr="3">
            {items.map((item, i) => (
              <Fragment key={item.id}>
                {i > 0 && <Separator size="4" />}
                <ActivityRow item={item} />
              </Fragment>
            ))}
          </Box>
        </ScrollArea>
      )}
    </Card>
  );
}
