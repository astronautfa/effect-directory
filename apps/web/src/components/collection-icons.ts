import type { EntryCollection } from "@effect-directory/content/schema";
import type { IconName } from "@erbium/icons";

export const collectionIcons = {
  community: "message-square",
  projects: "cube",
  tools: "magic-wand-01",
  tutorials: "book-open-01",
} as const satisfies Record<EntryCollection, IconName>;
