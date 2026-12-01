/**
 * The contract every Markdown entry's front matter must satisfy. Contributions
 * are validated against these schemas, so an invalid pull request fails CI.
 */
import { Schema } from "effect";

export const projectCategories = [
  "core",
  "library",
  "framework",
  "infrastructure",
  "application",
  "learning",
] as const;

export const toolKinds = [
  "skill",
  "mcp-server",
  "cli",
  "editor",
  "linter",
  "web",
] as const;

export const tutorialLevels = ["beginner", "intermediate", "advanced"] as const;

export const tutorialFormats = [
  "guide",
  "course",
  "docs",
  "video",
  "interactive",
] as const;

export const communityPlatforms = [
  "discord",
  "github",
  "x",
  "bluesky",
  "youtube",
  "linkedin",
  "podcast",
  "event",
  "website",
] as const;

const text = Schema.String.check(Schema.isNonEmpty());

const title = text.check(Schema.isMaxLength(70));

// Search engines show roughly 50 to 160 characters of a description.
const description = Schema.String.check(
  Schema.isMinLength(50),
  Schema.isMaxLength(160)
);

const isoDate = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u));

const webUrl = Schema.String.check(Schema.isPattern(/^https:\/\/\S+$/u));

// One command, as the reader pastes it into a terminal.
const command = Schema.String.check(Schema.isPattern(/^\S[^\n]*$/u));

const tag = Schema.String.check(
  Schema.isPattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)
);

const tags = Schema.Array(tag).check(
  Schema.isMinLength(1),
  Schema.isMaxLength(6),
  Schema.isUnique()
);

const entryFields = {
  addedAt: isoDate,
  featured: Schema.optionalKey(Schema.Boolean),
  description,
  tags,
  title,
};

export const Project = Schema.Struct({
  ...entryFields,
  category: Schema.Literals(projectCategories),
  createdAt: isoDate,
  license: Schema.optionalKey(text),
  maintainer: text,
  repository: webUrl,
  url: webUrl,
});

export const Tutorial = Schema.Struct({
  ...entryFields,
  author: text,
  effectVersion: Schema.optionalKey(Schema.Literals(["v3", "v4"])),
  format: Schema.Literals(tutorialFormats),
  level: Schema.Literals(tutorialLevels),
  /** Set only when the tutorial is hosted somewhere else. */
  url: Schema.optionalKey(webUrl),
});

export const Tool = Schema.Struct({
  ...entryFields,
  /** Set when one command installs or runs the tool. */
  install: Schema.optionalKey(command),
  kind: Schema.Literals(toolKinds),
  license: Schema.optionalKey(text),
  maintainer: text,
  repository: Schema.optionalKey(webUrl),
  url: webUrl,
});

export const Community = Schema.Struct({
  ...entryFields,
  official: Schema.Boolean,
  platform: Schema.Literals(communityPlatforms),
  url: webUrl,
});

export const BuiltWithEffect = Schema.Struct({
  ...entryFields,
  careersUrl: Schema.optionalKey(webUrl),
  repository: Schema.optionalKey(webUrl),
  sector: text,
  source: Schema.Literals(["open-source", "closed-source"]),
  url: webUrl,
});

export const Page = Schema.Struct({
  description,
  title,
  updatedAt: isoDate,
});

/** One schema per directory under `entries/`. */
export const collectionSchemas = {
  "built-with-effect": BuiltWithEffect,
  community: Community,
  pages: Page,
  projects: Project,
  tools: Tool,
  tutorials: Tutorial,
} as const;

export type Collection = keyof typeof collectionSchemas;

export type EntryCollection = Exclude<Collection, "pages">;

export type Meta<C extends Collection> = (typeof collectionSchemas)[C]["Type"];

export type ProjectMeta = Meta<"projects">;

export type TutorialMeta = Meta<"tutorials">;

export type ToolMeta = Meta<"tools">;

export type CommunityMeta = Meta<"community">;

export type PageMeta = Meta<"pages">;
