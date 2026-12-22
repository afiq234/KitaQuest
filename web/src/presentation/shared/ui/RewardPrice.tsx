import { Flex, Text } from "@radix-ui/themes";
import type { Rewards } from "@/domain";
import { headlineReward, secondaryRewards } from "../lib/format";

/** eBay-style price block: big headline reward + secondary line. */
export function RewardPrice({ rewards, size = "md" }: { rewards: Rewards; size?: "sm" | "md" | "lg" }) {
  const headline = { sm: "4", md: "5", lg: "7" } as const;
  const extra = secondaryRewards(rewards);
  return (
    <Flex direction="column" gap="0">
      <Text size={headline[size]} weight="bold">
        {headlineReward(rewards)}
      </Text>
      {extra && (
        <Text size={size === "lg" ? "2" : "1"} color="gray">
          {extra}
        </Text>
      )}
    </Flex>
  );
}
