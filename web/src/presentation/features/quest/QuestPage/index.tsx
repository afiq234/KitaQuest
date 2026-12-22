import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useQuestPresenter } from "./QuestPage.presenter";
import { QuestPageView } from "./QuestPage.view";

export function QuestPage() {
  const vm = useQuestPresenter();
  usePageTitle(vm.quest?.title);
  return <QuestPageView {...vm} />;
}
