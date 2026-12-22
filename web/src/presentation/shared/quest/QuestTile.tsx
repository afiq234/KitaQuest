import { Card, Flex, Inset, Text } from "@radix-ui/themes";
import { Link } from "react-router";
import type { QuestSummary } from "@/domain";
import { to } from "../../routes";
import { timeLeft } from "../lib/format";
import { QuestThumb } from "../ui/QuestThumb";
import { RewardPrice } from "../ui/RewardPrice";

/** Grid card (home page rows). */
export function QuestTile({ quest }: { quest: QuestSummary }) {
  return (
    <Card asChild size="1" className="quest-tile">
      <Link to={to.quest(quest.ref)}>
        <Inset clip="padding-box" side="top" pb="current">
          <QuestThumb type={quest.type} size="fill" />
        </Inset>
        <Flex direction="column" gap="1">
          <Text size="2" className="clamp-2" weight="medium">
            {quest.title}
          </Text>
          <RewardPrice rewards={quest.rewards} size="sm" />
          <Text size="1" color="gray" truncate>
            {quest.location ?? quest.category?.name ?? "Anywhere"}
            {quest.deadline ? ` · ${timeLeft(quest.deadline)}` : ""}
          </Text>
        </Flex>
      </Link>
    </Card>
  );
}
