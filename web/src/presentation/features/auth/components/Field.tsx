import { Flex, Text, TextField } from "@radix-ui/themes";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<typeof TextField.Root>, "onChange"> & {
  label: string;
  hint?: string;
  onValueChange: (value: string) => void;
};

/** Labelled text input (presentation only). */
export function Field({ label, hint, onValueChange, id, ...rest }: Props) {
  const inputId = id ?? `field-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <Flex direction="column" gap="1">
      <Text as="label" htmlFor={inputId} size="2" weight="medium">
        {label}
      </Text>
      <TextField.Root id={inputId} size="3" onChange={(e) => onValueChange(e.target.value)} {...rest} />
      {hint && (
        <Text size="1" color="gray">
          {hint}
        </Text>
      )}
    </Flex>
  );
}
