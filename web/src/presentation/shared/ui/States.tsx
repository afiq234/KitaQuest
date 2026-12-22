import { Box, Button, Callout, Card, Flex, Heading, Skeleton, Text } from "@radix-ui/themes";
import { ExclamationTriangleIcon } from "@radix-ui/react-icons";
import type { ReactNode } from "react";
import { errorMessage } from "@/domain";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <Card size="3" variant="surface">
      <Flex direction="column" align="center" gap="2" py="6" style={{ textAlign: "center" }}>
        <Text size="8" aria-hidden>
          🧭
        </Text>
        <Heading size="4">{title}</Heading>
        {description && (
          <Text color="gray" size="2">
            {description}
          </Text>
        )}
        {action && <Box mt="2">{action}</Box>}
      </Flex>
    </Card>
  );
}

export function ErrorCallout({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <Callout.Root color="red" role="alert">
      <Callout.Icon>
        <ExclamationTriangleIcon />
      </Callout.Icon>
      <Callout.Text>
        {errorMessage(error)}{" "}
        {onRetry && (
          <Button size="1" variant="ghost" color="red" onClick={onRetry}>
            Try again
          </Button>
        )}
      </Callout.Text>
    </Callout.Root>
  );
}

export function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <Callout.Root color="red" size="1" role="alert">
      <Callout.Icon>
        <ExclamationTriangleIcon />
      </Callout.Icon>
      <Callout.Text>{errorMessage(error)}</Callout.Text>
    </Callout.Root>
  );
}

export function LoadingRows({ count = 4, height = 120 }: { count?: number; height?: number }) {
  return (
    <Flex direction="column" gap="3">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} height={`${height}px`} />
      ))}
    </Flex>
  );
}
