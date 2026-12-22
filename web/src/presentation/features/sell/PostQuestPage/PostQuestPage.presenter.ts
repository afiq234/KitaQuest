import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { type Currency, type Difficulty, type QuestType, REWARD_CAPS } from "@/domain";
import { usePostQuest } from "../../../data/mutations";
import { useCategories } from "../../../data/queries";
import { to } from "../../../routes";

const INITIAL = {
  categoryId: "",
  type: "errands" as QuestType,
  title: "",
  description: "",
  difficulty: "E" as Difficulty,
  xp: "50",
  rep: "5",
  moneyAmount: "",
  currency: "MYR" as Currency,
  item: "",
  location: "",
  deadline: "",
};
export type PostQuestForm = typeof INITIAL;

const toNumber = (v: string) => (v.trim() === "" ? undefined : Number(v));

export function usePostQuestPresenter() {
  const navigate = useNavigate();
  const categories = useCategories();
  const post = usePostQuest();
  const [form, setForm] = useState<PostQuestForm>(INITIAL);

  const set = <K extends keyof PostQuestForm>(key: K) => (value: PostQuestForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const setDifficulty = (difficulty: Difficulty) =>
    setForm((f) => {
      // keep rewards inside the new cap so the form stays valid
      const cap = REWARD_CAPS[difficulty];
      return { ...f, difficulty, xp: String(Math.min(Number(f.xp) || 0, cap.xp)), rep: String(Math.min(Number(f.rep) || 0, cap.rep)) };
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    post.mutate(
      {
        title: form.title,
        description: form.description,
        type: form.type,
        difficulty: form.difficulty,
        categoryId: form.categoryId,
        xp: toNumber(form.xp) ?? 0,
        rep: toNumber(form.rep) ?? 0,
        moneyAmount: toNumber(form.moneyAmount),
        currency: form.currency,
        item: form.item,
        location: form.location,
        deadline: form.deadline ? new Date(`${form.deadline}T23:59:59`) : undefined,
      },
      { onSuccess: (ref) => navigate(to.quest(ref)) },
    );
  };

  return {
    form,
    set,
    setDifficulty,
    cap: REWARD_CAPS[form.difficulty],
    categories: categories.data ?? [],
    categoriesLoading: categories.isPending,
    submit,
    pending: post.isPending,
    error: post.error,
    minDeadline: new Date().toISOString().slice(0, 10),
  };
}

export type PostQuestViewModel = ReturnType<typeof usePostQuestPresenter>;
