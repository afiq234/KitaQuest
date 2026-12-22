import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { useAuthMutations } from "../../../data/mutations";
import { to } from "../../../routes";
import { useRedirectTarget } from "../useRedirectTarget";

export function useLoginPresenter() {
  const navigate = useNavigate();
  const next = useRedirectTarget();
  const { login } = useAuthMutations();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  return {
    username,
    setUsername,
    password,
    setPassword,
    submit: (e: FormEvent) => {
      e.preventDefault();
      login.mutate({ username, password }, { onSuccess: () => navigate(next, { replace: true }) });
    },
    pending: login.isPending,
    error: login.error,
    registerHref: to.register(next === to.home() ? undefined : next),
  };
}

export type LoginViewModel = ReturnType<typeof useLoginPresenter>;
