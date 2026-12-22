import { Box, Container, Flex, Grid, Separator, Text } from "@radix-ui/themes";
import { to } from "../../routes";
import { RouterLink } from "../ui/RouterLink";

export function SiteFooter() {
  return (
    <Box asChild mt="9" className="site-footer">
      <footer>
        <Separator size="4" />
        <Container size="4" px="4" py="6">
          <Grid columns={{ initial: "2", sm: "4" }} gap="5">
            <Flex direction="column" gap="2">
              <Text weight="bold" size="2">Buy help</Text>
              <RouterLink to={to.search()} size="2" color="gray">Browse quests</RouterLink>
              <RouterLink to={to.search({ sort: "rewards", status: "open" })} size="2" color="gray">Top rewards</RouterLink>
            </Flex>
            <Flex direction="column" gap="2">
              <Text weight="bold" size="2">Give quests</Text>
              <RouterLink to={to.post()} size="2" color="gray">Post a quest</RouterLink>
              <RouterLink to={to.account("listings")} size="2" color="gray">My listings</RouterLink>
            </Flex>
            <Flex direction="column" gap="2">
              <Text weight="bold" size="2">Account</Text>
              <RouterLink to={to.register()} size="2" color="gray">Register</RouterLink>
              <RouterLink to={to.login()} size="2" color="gray">Sign in</RouterLink>
            </Flex>
            <Flex direction="column" gap="2">
              <Text weight="bold" size="2">Community rules</Text>
              <Text size="2" color="gray">
                Every new listing is reviewed before it goes live. No adult, political or harmful content.
              </Text>
            </Flex>
          </Grid>
          <Text as="p" size="1" color="gray" mt="6">
            © {new Date().getFullYear()} KitaQuest · An open guild for real-life quests. Rewards are paid directly between people.
          </Text>
        </Container>
      </footer>
    </Box>
  );
}
