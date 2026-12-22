import { Button, Flex, Separator, Text } from "@radix-ui/themes";
import { FormError, RouterLink } from "../../../shared/ui";
import { AuthCard } from "../components/AuthCard";
import { Field } from "../components/Field";
import type { LoginViewModel } from "./LoginPage.presenter";

export function LoginPageView(vm: LoginViewModel) {
  return (
    <AuthCard
      title="Sign in"
      subtitle={
        <>
          New to KitaQuest? <RouterLink to={vm.registerHref}>Create an account</RouterLink>
        </>
      }
    >
      <form onSubmit={vm.submit}>
        <Flex direction="column" gap="4">
          <Field label="Username" autoComplete="username" autoFocus value={vm.username} onValueChange={vm.setUsername} />
          <Field label="Password" type="password" autoComplete="current-password" value={vm.password} onValueChange={vm.setPassword} />
          <FormError error={vm.error} />
          <Button size="3" radius="full" type="submit" loading={vm.pending}>
            Continue
          </Button>
        </Flex>
      </form>
      <Separator size="4" />
      <Text size="1" color="gray">
        By signing in you agree to keep listings friendly: no adult, political or harmful content.
      </Text>
    </AuthCard>
  );
}
