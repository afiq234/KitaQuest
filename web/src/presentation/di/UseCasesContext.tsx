import { createContext, useContext, type ReactNode } from "react";
import type { UseCases } from "@/application";

const UseCasesContext = createContext<UseCases | null>(null);

/** Presentation receives use cases from the composition root — it never constructs repositories itself. */
export function UseCasesProvider({ value, children }: { value: UseCases; children: ReactNode }) {
  return <UseCasesContext.Provider value={value}>{children}</UseCasesContext.Provider>;
}

export function useUseCases(): UseCases {
  const value = useContext(UseCasesContext);
  if (!value) throw new Error("useUseCases must be used inside <UseCasesProvider>");
  return value;
}
