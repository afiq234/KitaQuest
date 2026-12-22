import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { usePostQuestPresenter } from "./PostQuestPage.presenter";
import { PostQuestPageView } from "./PostQuestPage.view";

export function PostQuestPage() {
  usePageTitle("Post a quest");
  return <PostQuestPageView {...usePostQuestPresenter()} />;
}
