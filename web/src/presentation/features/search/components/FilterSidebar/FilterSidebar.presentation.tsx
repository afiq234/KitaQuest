import { Button, Flex, Heading, RadioGroup, Separator, Text } from "@radix-ui/themes";
import { STATUS_OPTIONS } from "../../searchParams";
import type { FilterSidebarProps } from "./FilterSidebar.control";

/** P — eBay-like left refinement panel. */
export function FilterSidebarPresentation({ categories, selectedCategory, selectedStatus, selectCategory, selectStatus, clearAll }: FilterSidebarProps) {
  return (
    <Flex direction="column" gap="4" asChild>
      <aside aria-label="Filters">
        <Flex justify="between" align="center">
          <Heading size="3">Filter</Heading>
          <Button variant="ghost" size="1" onClick={clearAll}>
            Clear all
          </Button>
        </Flex>
        <Separator size="4" />
        <Flex direction="column" gap="2">
          <Text size="2" weight="bold">
            Category
          </Text>
          <RadioGroup.Root size="2" value={selectedCategory} onValueChange={selectCategory}>
            <RadioGroup.Item value="all">All categories</RadioGroup.Item>
            {categories.map((c) => (
              <RadioGroup.Item key={c.slug} value={c.slug}>
                {c.name}{" "}
                <Text color="gray" size="1">
                  ({c.openQuestCount})
                </Text>
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
        </Flex>
        <Separator size="4" />
        <Flex direction="column" gap="2">
          <Text size="2" weight="bold">
            Availability
          </Text>
          <RadioGroup.Root size="2" value={selectedStatus} onValueChange={selectStatus}>
            {STATUS_OPTIONS.map((o) => (
              <RadioGroup.Item key={o.value} value={o.value}>
                {o.label}
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
        </Flex>
      </aside>
    </Flex>
  );
}
