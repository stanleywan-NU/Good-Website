import { useSyncExternalStore } from "react";

// Adding ?draft to a page's address shows the spaces still waiting to be filled
// in. Visitors never see them.
const noChanges = () => () => {};
const askedForDraft = () => new URLSearchParams(window.location.search).has("draft");

export function useDraft() {
  return useSyncExternalStore(noChanges, askedForDraft, () => false);
}
