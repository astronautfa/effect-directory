import type { EntryCollection } from "@effect-directory/content";
import type { IconName } from "@erbium-ui/icons";

export const collectionIcons = {
  "built-with-effect": "globe",
  community: "message-square",
  projects: "cube",
  tools: "magic-wand-01",
  tutorials: "book-open-01",
} as const satisfies Record<EntryCollection, IconName>;
