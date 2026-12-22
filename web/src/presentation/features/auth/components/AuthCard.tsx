import { Box, Card, Flex, Heading, Text } from "@radix-ui/themes";
import type { ReactNode } from "react";

/** Shared frame for sign-in / register (presentation only). */
export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <Flex justify="center" py="6">
      <Box width="100%" maxWidth="440px">
        <Card size="4">
          <Flex direction="column" gap="4">
            <Box>
              <Heading size="7" mb="1">
                {title}
              </Heading>
              {subtitle && (
                <Text size="2" color="gray">
                  {subtitle}
                </Text>
              )}
            </Box>
            {children}
          </Flex>
        </Card>
        {footer && (
          <Flex justify="center" mt="4">
            {footer}
          </Flex>
        )}
      </Box>
    </Flex>
  );
}
