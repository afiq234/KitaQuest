import { Avatar, Box, Button, Card, Flex, Grid, Heading, Skeleton, Text } from "@radix-ui/themes";
import { ArrowRightIcon } from "@radix-ui/react-icons";
import { Link } from "react-router";
import { to } from "../../../routes";
import { initials } from "../../../shared/lib/format";
import { QuestTile } from "../../../shared/quest";
import { EmptyState, ErrorCallout, RouterLink } from "../../../shared/ui";
import { ActivityFeed } from "./ActivityFeed";
import type { HomeViewModel } from "./HomePage.presenter";

function SectionHeader({ title, link }: { title: string; link?: { to: string; label: string } }) {
  return (
    <Flex justify="between" align="end" mb="3">
      <Heading size="5">{title}</Heading>
      {link && (
        <RouterLink to={link.to} size="2" weight="medium">
          {link.label} <ArrowRightIcon style={{ verticalAlign: "-2px" }} />
        </RouterLink>
      )}
    </Flex>
  );
}

const TileSkeletons = ({ count }: { count: number }) => (
  <>
    {Array.from({ length: count }, (_, i) => (
      <Skeleton key={i} height="260px" />
    ))}
  </>
);

/** Passive view (MVP): renders the view model, no data fetching. */
export function HomePageView({ greetingName, activity, categories, topRewards, fresh, adventurers }: HomeViewModel) {
  return (
    <Flex direction="column" gap="7">
      {/* hero */}
      <Card size="4" className="hero">
        <Flex direction={{ initial: "column", sm: "row" }} justify="between" align={{ initial: "start", sm: "center" }} gap="4">
          <Box>
            <Heading size="8" mb="2">
              {greetingName ? `Welcome back, ${greetingName}` : "Real-life quests, right next door"}
            </Heading>
            <Text size="4" as="p" color="gray">
              Help a neighbour, earn XP, reputation and rewards. Or post your own quest in minutes.
            </Text>
          </Box>
          <Flex gap="3" wrap="wrap">
            <Button asChild size="3" radius="full">
              <Link to={to.search({ status: "open" })}>Find a quest</Link>
            </Button>
            <Button asChild size="3" radius="full" variant="outline">
              <Link to={to.post()}>Post a quest</Link>
            </Button>
          </Flex>
        </Flex>
      </Card>

      {/* guild forum: recent quest updates */}
      <section>
        <ActivityFeed {...activity} />
      </section>

      {/* categories */}
      <section>
        <SectionHeader title="Explore popular categories" />
        {categories.error ? (
          <ErrorCallout error={categories.error} />
        ) : (
          <Grid columns={{ initial: "3", sm: "5", md: "6" }} gap="4">
            {categories.loading
              ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} height="140px" />)
              : categories.items.map((c) => (
                  <Link key={c.slug} to={to.category(c.slug)} className="category-circle">
                    <span className="category-circle-icon">{c.emoji}</span>
                    <Text size="2" weight="medium" align="center">
                      {c.name}
                    </Text>
                    <Text size="1" color="gray">
                      {c.openQuestCount} open
                    </Text>
                  </Link>
                ))}
          </Grid>
        )}
      </section>

      {/* top rewards */}
      <section>
        <SectionHeader title="Top rewards" link={{ to: to.search({ sort: "rewards", status: "open" }), label: "See all" }} />
        {topRewards.error ? (
          <ErrorCallout error={topRewards.error} onRetry={topRewards.retry} />
        ) : (
          <Grid columns={{ initial: "2", sm: "3", md: "6" }} gap="4">
            {topRewards.loading ? <TileSkeletons count={6} /> : topRewards.items.map((q) => <QuestTile key={q.ref.giverId + q.ref.slug} quest={q} />)}
          </Grid>
        )}
      </section>

      <Grid columns={{ initial: "1", md: "4" }} gap="6">
        {/* recently listed */}
        <Box gridColumn={{ md: "span 3" }}>
          <SectionHeader title="Recently listed" link={{ to: to.search({ sort: "new" }), label: "See all" }} />
          {fresh.error ? (
            <ErrorCallout error={fresh.error} onRetry={fresh.retry} />
          ) : !fresh.loading && fresh.items.length === 0 ? (
            <EmptyState title="No open quests yet" description="Be the first to post one." />
          ) : (
            <Grid columns={{ initial: "2", sm: "3", md: "4" }} gap="4">
              {fresh.loading ? <TileSkeletons count={8} /> : fresh.items.map((q) => <QuestTile key={q.ref.giverId + q.ref.slug} quest={q} />)}
            </Grid>
          )}
        </Box>

        {/* top adventurers */}
        <Box>
          <SectionHeader title="Top adventurers" />
          <Card size="2">
            <Flex direction="column" gap="3">
              {adventurers.length === 0 && (
                <Text size="2" color="gray">
                  No adventurers yet.
                </Text>
              )}
              {adventurers.map((a, i) => (
                <Flex key={a.id} align="center" gap="3">
                  <Text size="2" color="gray" style={{ width: 16 }}>
                    {i + 1}
                  </Text>
                  <Avatar size="2" radius="full" src={a.picture} fallback={initials(a.name)} />
                  <Flex direction="column" minWidth="0" flexGrow="1">
                    <RouterLink to={to.profile(a.id)} size="2" weight="medium" truncate>
                      {a.name}
                    </RouterLink>
                    <Text size="1" color="gray">
                      Level {a.progress.level} · {a.progress.xp.toLocaleString()} XP
                    </Text>
                  </Flex>
                </Flex>
              ))}
            </Flex>
          </Card>
        </Box>
      </Grid>
    </Flex>
  );
}
