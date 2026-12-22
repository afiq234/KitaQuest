import { Theme } from "@radix-ui/themes";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { UseCasesProvider } from "@/presentation/di/UseCasesContext";
import type { Container } from "../di/container";

export function AppProviders({ container, children }: { container: Container; children: ReactNode }) {
  return (
    <QueryClientProvider client={container.queryClient}>
      <UseCasesProvider value={container.useCases}>
        <Theme accentColor="blue" grayColor="slate" radius="large" scaling="100%" appearance="light">
          {children}
        </Theme>
      </UseCasesProvider>
    </QueryClientProvider>
  );
}
