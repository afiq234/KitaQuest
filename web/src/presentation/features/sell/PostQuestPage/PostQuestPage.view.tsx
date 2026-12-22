import { Box, Button, Callout, Card, Flex, Grid, Heading, SegmentedControl, Select, Text, TextArea, TextField } from "@radix-ui/themes";
import { InfoCircledIcon } from "@radix-ui/react-icons";
import type { ReactNode } from "react";
import { CURRENCIES, type Currency, type Difficulty, QUEST_TYPES, type QuestType, RANKS, RANK_TITLE } from "@/domain";
import { FormError } from "../../../shared/ui";
import type { PostQuestViewModel } from "./PostQuestPage.presenter";

function Labelled({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <Flex direction="column" gap="1">
      <Text as="label" size="2" weight="medium" htmlFor={htmlFor}>
        {label}
      </Text>
      {children}
      {hint && (
        <Text size="1" color="gray">
          {hint}
        </Text>
      )}
    </Flex>
  );
}

export function PostQuestPageView({ form, set, setDifficulty, cap, categories, categoriesLoading, submit, pending, error, minDeadline }: PostQuestViewModel) {
  return (
    <Flex direction="column" gap="5" maxWidth="820px" mx="auto">
      <Box>
        <Heading size="7">Post a quest</Heading>
        <Text color="gray">Describe what you need. Adventurers nearby will apply.</Text>
      </Box>

      <Callout.Root color="blue" variant="surface">
        <Callout.Icon>
          <InfoCircledIcon />
        </Callout.Icon>
        <Callout.Text>
          Every new listing is reviewed by an admin before it goes live. Listings with adult, political or harmful content are rejected.
        </Callout.Text>
      </Callout.Root>

      <form onSubmit={submit}>
        <Flex direction="column" gap="4">
          <Card size="3">
            <Flex direction="column" gap="4">
              <Heading size="4">1. The basics</Heading>
              <Labelled label="Title" htmlFor="title" hint="Be specific, e.g. “Carry a sofa up to the 3rd floor”.">
                <TextField.Root id="title" size="3" value={form.title} onChange={(e) => set("title")(e.target.value)} maxLength={120} />
              </Labelled>
              <Grid columns={{ initial: "1", sm: "2" }} gap="4">
                <Labelled label="Category">
                  <Select.Root value={form.categoryId} onValueChange={set("categoryId")} disabled={categoriesLoading}>
                    <Select.Trigger placeholder="Choose a category" />
                    <Select.Content position="popper">
                      {categories.map((c) => (
                        <Select.Item key={c.id} value={c.id}>
                          {c.emoji} {c.name}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Root>
                </Labelled>
                <Labelled label="Type of work">
                  <Select.Root value={form.type} onValueChange={(v) => set("type")(v as QuestType)}>
                    <Select.Trigger />
                    <Select.Content position="popper">
                      {QUEST_TYPES.map((t) => (
                        <Select.Item key={t.id} value={t.id}>
                          {t.label}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select.Root>
                </Labelled>
              </Grid>
              <Labelled label="Description" htmlFor="description" hint="What, where, when, and anything to bring.">
                <TextArea id="description" rows={6} value={form.description} onChange={(e) => set("description")(e.target.value)} maxLength={4000} />
              </Labelled>
              <Grid columns={{ initial: "1", sm: "2" }} gap="4">
                <Labelled label="Location (optional)" htmlFor="location">
                  <TextField.Root id="location" value={form.location} onChange={(e) => set("location")(e.target.value)} placeholder="e.g. Bangsar" />
                </Labelled>
                <Labelled label="Deadline (optional)" htmlFor="deadline">
                  <TextField.Root id="deadline" type="date" min={minDeadline} value={form.deadline} onChange={(e) => set("deadline")(e.target.value)} />
                </Labelled>
              </Grid>
            </Flex>
          </Card>

          <Card size="3">
            <Flex direction="column" gap="4">
              <Heading size="4">2. Difficulty & rewards</Heading>
              <Labelled label="Difficulty" hint={`${RANK_TITLE[form.difficulty]} — up to ${cap.xp} XP and ${cap.rep} reputation.`}>
                <SegmentedControl.Root value={form.difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)}>
                  {RANKS.map((r) => (
                    <SegmentedControl.Item key={r} value={r}>
                      {r}
                    </SegmentedControl.Item>
                  ))}
                </SegmentedControl.Root>
              </Labelled>
              <Grid columns={{ initial: "1", sm: "2" }} gap="4">
                <Labelled label={`XP (max ${cap.xp})`} htmlFor="xp">
                  <TextField.Root id="xp" type="number" min={0} max={cap.xp} value={form.xp} onChange={(e) => set("xp")(e.target.value)} />
                </Labelled>
                <Labelled label={`Reputation (max ${cap.rep})`} htmlFor="rep">
                  <TextField.Root id="rep" type="number" min={0} max={cap.rep} value={form.rep} onChange={(e) => set("rep")(e.target.value)} />
                </Labelled>
              </Grid>
              <Grid columns={{ initial: "1", sm: "2" }} gap="4">
                <Labelled label="Cash reward (optional)" hint="Paid directly by you to the adventurer.">
                  <Flex gap="2">
                    <TextField.Root
                      type="number"
                      min={0}
                      step="0.01"
                      style={{ flex: 1 }}
                      value={form.moneyAmount}
                      onChange={(e) => set("moneyAmount")(e.target.value)}
                      placeholder="0"
                      aria-label="Cash amount"
                    />
                    <Select.Root value={form.currency} onValueChange={(v) => set("currency")(v as Currency)}>
                      <Select.Trigger aria-label="Currency" />
                      <Select.Content position="popper">
                        {CURRENCIES.map((c) => (
                          <Select.Item key={c} value={c}>
                            {c}
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Root>
                  </Flex>
                </Labelled>
                <Labelled label="Other reward (optional)" htmlFor="item">
                  <TextField.Root id="item" value={form.item} onChange={(e) => set("item")(e.target.value)} placeholder="e.g. Nasi lemak breakfast" maxLength={80} />
                </Labelled>
              </Grid>
            </Flex>
          </Card>

          <FormError error={error} />
          <Flex justify="end">
            <Button size="3" radius="full" type="submit" loading={pending}>
              Submit for review
            </Button>
          </Flex>
        </Flex>
      </form>
    </Flex>
  );
}
