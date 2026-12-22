import { Box, Button, Flex, Grid, Heading, Select, Spinner, Text } from "@radix-ui/themes";
import { Link } from "react-router";
import type { QuestSort } from "@/domain";
import { to } from "../../../routes";
import { QuestRow } from "../../../shared/quest";
import { EmptyState, ErrorCallout, LoadingRows } from "../../../shared/ui";
import { FilterSidebar } from "../components/FilterSidebar";
import { SORT_OPTIONS } from "../searchParams";
import type { SearchViewModel } from "./SearchPage.presenter";

export function SearchPageView(vm: SearchViewModel) {
  return (
    <Grid columns={{ initial: "1", md: "240px 1fr" }} gap="6">
      <Box className="hide-mobile">
        <FilterSidebar />
      </Box>
      <Flex direction="column" gap="4" minWidth="0">
        <Flex justify="between" align={{ initial: "start", sm: "center" }} direction={{ initial: "column", sm: "row" }} gap="3">
          <Box>
            <Heading size="6">{vm.heading}</Heading>
            <Text size="2" color="gray">
              {vm.loading ? "Searching…" : `${vm.count.toLocaleString()} ${vm.count === 1 ? "result" : "results"}`}
              {vm.categoryDescription ? ` · ${vm.categoryDescription}` : ""}
            </Text>
          </Box>
          <Flex align="center" gap="2">
            {vm.refreshing && <Spinner />}
            <Text size="2" color="gray">
              Sort:
            </Text>
            <Select.Root value={vm.sort} onValueChange={(v) => vm.setSort(v as QuestSort)}>
              <Select.Trigger radius="full" />
              <Select.Content position="popper">
                {SORT_OPTIONS.map((o) => (
                  <Select.Item key={o.value} value={o.value}>
                    {o.label}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
          </Flex>
        </Flex>

        <Box className="show-mobile">
          <FilterSidebar />
        </Box>

        {vm.error ? (
          <ErrorCallout error={vm.error} onRetry={vm.retry} />
        ) : vm.loading ? (
          <LoadingRows />
        ) : vm.results.length === 0 ? (
          <EmptyState
            title="No quests match your search"
            description="Try fewer words, another category, or include finished quests."
            action={
              <Button asChild radius="full">
                <Link to={to.post()}>Post this quest yourself</Link>
              </Button>
            }
          />
        ) : (
          <Flex direction="column" gap="3">
            {vm.results.map((q) => (
              <QuestRow key={q.ref.giverId + q.ref.slug} quest={q} />
            ))}
          </Flex>
        )}
      </Flex>
    </Grid>
  );
}
