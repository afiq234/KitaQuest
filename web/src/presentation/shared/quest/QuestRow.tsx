import { Box, Card, Flex, Separator, Text } from "@radix-ui/themes";
import { ChatBubbleIcon, PersonIcon, SewingPinIcon } from "@radix-ui/react-icons";
import type { ReactNode } from "react";
import type { QuestSummary } from "@/domain";
import { to } from "../../routes";
import { timeAgo, timeLeft } from "../lib/format";
import { DifficultyBadge, ModerationBadge, StatusBadge } from "../ui/Badges";
import { QuestThumb } from "../ui/QuestThumb";
import { RewardPrice } from "../ui/RewardPrice";
import { RouterLink } from "../ui/RouterLink";

/** Search-result style row: thumbnail | title + meta | price. */
export function QuestRow({ quest, aside }: { quest: QuestSummary; aside?: ReactNode }) {
  return (
    <Card size="2" className="quest-row">
      <Flex gap="4" align="start">
        <Box className="quest-row-thumb">
          <QuestThumb type={quest.type} size={132} />
        </Box>
        <Flex direction="column" gap="2" flexGrow="1" minWidth="0">
          <Flex gap="2" wrap="wrap" align="center">
            {quest.moderation && quest.moderation.status !== "approved" && <ModerationBadge status={quest.moderation.status} />}
            <StatusBadge status={quest.status} />
            <DifficultyBadge difficulty={quest.difficulty} />
          </Flex>
          <RouterLink to={to.quest(quest.ref)} size="4" weight="medium" className="clamp-2" highContrast underline="hover">
            {quest.title}
          </RouterLink>
          <Text size="2" color="gray" className="clamp-2">
            {quest.description}
          </Text>
          <Flex gap="3" wrap="wrap">
            {quest.location && (
              <Text size="1" color="gray">
                <SewingPinIcon style={{ verticalAlign: "-2px" }} /> {quest.location}
              </Text>
            )}
            <Text size="1" color="gray">
              <PersonIcon style={{ verticalAlign: "-2px" }} /> {quest.giver.name} ({quest.giver.reputation})
            </Text>
            <Text size="1" color="gray">
              <ChatBubbleIcon style={{ verticalAlign: "-2px" }} /> {quest.applicantCount} applied · {quest.commentCount} questions
            </Text>
          </Flex>
          <Box className="show-mobile">
            <RewardPrice rewards={quest.rewards} size="sm" />
          </Box>
          {quest.moderation?.status === "rejected" && quest.moderation.reason && (
            <Text size="1" color="red">
              Rejected: {quest.moderation.reason}
            </Text>
          )}
        </Flex>
        <Separator orientation="vertical" size="4" className="hide-mobile" />
        <Flex direction="column" gap="1" className="quest-row-price">
          <RewardPrice rewards={quest.rewards} />
          <Text size="1" color="gray">
            {quest.deadline ? timeLeft(quest.deadline) : `Posted ${timeAgo(quest.createdAt)}`}
          </Text>
          {aside}
        </Flex>
      </Flex>
    </Card>
  );
}
