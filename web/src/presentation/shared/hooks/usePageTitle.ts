import { useEffect } from "react";

export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | KitaQuest` : "KitaQuest — real-life quests near you";
  }, [title]);
}
