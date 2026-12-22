import { Button, Flex } from "@radix-ui/themes";
import { FormError, RouterLink } from "../../../shared/ui";
import { AuthCard } from "../components/AuthCard";
import { Field } from "../components/Field";
import type { RegisterViewModel } from "./RegisterPage.presenter";

export function RegisterPageView(vm: RegisterViewModel) {
  return (
    <AuthCard
      title="Create an account"
      subtitle={
        <>
          Already have one? <RouterLink to={vm.loginHref}>Sign in</RouterLink>
        </>
      }
    >
      <form onSubmit={vm.submit}>
        <Flex direction="column" gap="4">
          <Field label="Display name" hint="Shown on your quests and profile." autoFocus value={vm.form.displayName} onValueChange={vm.setDisplayName} />
          <Field label="Username" hint="3–24 characters: letters, numbers or _" autoComplete="username" value={vm.form.username} onValueChange={vm.setUsername} />
          <Field label="Password" type="password" hint="At least 8 characters." autoComplete="new-password" value={vm.form.password} onValueChange={vm.setPassword} />
          <Field label="Confirm password" type="password" autoComplete="new-password" value={vm.form.confirmPassword} onValueChange={vm.setConfirmPassword} />
          <FormError error={vm.error} />
          <Button size="3" radius="full" type="submit" loading={vm.pending}>
            Create account
          </Button>
        </Flex>
      </form>
    </AuthCard>
  );
}
