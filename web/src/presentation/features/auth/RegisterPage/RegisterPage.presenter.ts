import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { useAuthMutations } from "../../../data/mutations";
import { to } from "../../../routes";
import { useRedirectTarget } from "../useRedirectTarget";

export function useRegisterPresenter() {
  const navigate = useNavigate();
  const next = useRedirectTarget();
  const { register } = useAuthMutations();
  const [form, setForm] = useState({ displayName: "", username: "", password: "", confirmPassword: "" });
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  return {
    form,
    setDisplayName: set("displayName"),
    setUsername: set("username"),
    setPassword: set("password"),
    setConfirmPassword: set("confirmPassword"),
    submit: (e: FormEvent) => {
      e.preventDefault();
      register.mutate(form, { onSuccess: () => navigate(next, { replace: true }) });
    },
    pending: register.isPending,
    error: register.error,
    loginHref: to.login(next === to.home() ? undefined : next),
  };
}

export type RegisterViewModel = ReturnType<typeof useRegisterPresenter>;
