import { Avatar, Flex, Text } from "@radix-ui/themes";
import type { Person } from "@/domain";
import { initials } from "../lib/format";
import { to } from "../../routes";
import { RouterLink } from "./RouterLink";

/** Seller-style identity: avatar, name, (reputation) and level. */
export function PersonLink({ person, size = "2", showStats = true }: { person: Person; size?: "1" | "2" | "3"; showStats?: boolean }) {
  return (
    <Flex align="center" gap="2" minWidth="0">
      <Avatar size={size} radius="full" src={person.picture} fallback={initials(person.name)} />
      <Flex direction="column" minWidth="0">
        <RouterLink to={to.profile(person.id)} size={size} weight="medium" truncate>
          {person.name}
        </RouterLink>
        {showStats && (
          <Text size="1" color="gray">
            ({person.reputation}) · Level {person.level} · Rank {person.rank}
          </Text>
        )}
      </Flex>
    </Flex>
  );
}
