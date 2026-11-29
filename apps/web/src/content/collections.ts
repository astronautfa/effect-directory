/** What each collection is called and where its pages live. */
import type { EntryCollection } from "@effect-directory/content/schema";

import { site } from "../site.ts";
import type { AnyEntry, Entry } from "./entry-schema.ts";

export const entryCollections = [
  "projects",
  "tools",
  "tutorials",
  "community",
] as const satisfies readonly EntryCollection[];

export const isEntryCollection = (value: string): value is EntryCollection =>
  entryCollections.some((collection) => collection === value);

export const collectionInfo = {
  community: {
    description:
      "Where Effect developers meet: chat, discussions, social accounts, videos, podcasts and events around Effect-TS.",
    singular: "Community",
    title: "Community",
  },
  projects: {
    description:
      "Libraries, frameworks, infrastructure and applications built with Effect, filterable by category and tag.",
    singular: "Project",
    title: "Projects",
  },
  tools: {
    description:
      "Agent skills, MCP servers, command line tools, editor support and linters for writing Effect, with the commands that install them.",
    singular: "Tool",
    title: "Tools",
  },
  tutorials: {
    description:
      "Guides, courses, videos and documentation for learning Effect, from your first program to production HTTP services.",
    singular: "Tutorial",
    title: "Tutorials",
  },
} as const satisfies Record<
  EntryCollection,
  { description: string; singular: string; title: string }
>;

export const homeInfo = {
  description: site.description,
  title: site.host,
} as const;

const labels = {
  bluesky: "Bluesky",
  cli: "CLI",
  community: "Community run",
  docs: "Documentation",
  github: "GitHub",
  linkedin: "LinkedIn",
  "mcp-server": "MCP server",
  official: "Official",
  web: "Web app",
  x: "X",
  youtube: "YouTube",
} as const;

const hasLabel = (value: string): value is keyof typeof labels =>
  Object.hasOwn(labels, value);

/** Turns a front matter value into the words a reader sees. */
export const label = (value: string) =>
  hasLabel(value)
    ? labels[value]
    : `${value.charAt(0).toUpperCase()}${value.slice(1)}`;

export const entryPath = (entry: Pick<AnyEntry, "collection" | "slug">) =>
  entry.collection === "pages"
    ? `/${entry.slug}`
    : `/${entry.collection}/${entry.slug}`;

export const markdownPath = (path: string) =>
  path === "/" ? "/index.md" : `${path}.md`;

export const imagePath = (path: string) =>
  `/og${path === "/" ? "/index" : path}.png`;

export const sourceFile = (entry: Pick<AnyEntry, "collection" | "slug">) =>
  `packages/content/entries/${entry.collection}/${entry.slug}.md`;

export const editUrl = (entry: Pick<AnyEntry, "collection" | "slug">) =>
  `${site.repository}/edit/main/${sourceFile(entry)}`;

/** The date an entry is sorted and described by, with what it means. */
export const entryDate = (entry: Entry) =>
  entry.collection === "projects"
    ? { label: "Created", value: entry.createdAt }
    : { label: "Added", value: entry.addedAt };

/** Who made it, or where it happens. */
export const entryByline = (entry: Entry) => {
  switch (entry.collection) {
    case "projects":
    case "tools": {
      return entry.maintainer;
    }

    case "community": {
      return label(entry.platform);
    }

    case "tutorials": {
      return entry.author;
    }

    default: {
      return entry satisfies never;
    }
  }
};

export interface EntryLink {
  readonly href: string;
  readonly kind: "repository" | "website";
  readonly label: string;
}

const websiteLabel = {
  community: "Open",
  projects: "Visit website",
  tools: "Visit website",
  tutorials: "Open tutorial",
} as const satisfies Record<EntryCollection, string>;

/** The places an entry points to outside this site. */
export const entryLinks = (entry: Entry): readonly EntryLink[] => {
  const links: EntryLink[] = [];
  const repository = "repository" in entry ? entry.repository : undefined;

  // A project or tool whose home is its repository links to it once.
  if (entry.url !== undefined && entry.url !== repository) {
    links.push({
      href: entry.url,
      kind: "website",
      label: websiteLabel[entry.collection],
    });
  }

  if (repository !== undefined) {
    links.push({ href: repository, kind: "repository", label: "Repository" });
  }

  return links;
};

/** The collection specific details, as name and value pairs. */
export const entryFacts = (
  entry: Entry
): readonly (readonly [string, string])[] => {
  switch (entry.collection) {
    case "projects": {
      return [
        ["Category", label(entry.category)],
        ["Maintainer", entry.maintainer],
        ...(entry.license === undefined
          ? []
          : ([["License", entry.license]] as const)),
      ];
    }

    case "tutorials": {
      return [
        ["Level", label(entry.level)],
        ["Format", label(entry.format)],
        ["Author", entry.author],
        ...(entry.effectVersion === undefined
          ? []
          : ([["Effect version", entry.effectVersion]] as const)),
      ];
    }

    case "tools": {
      return [
        ["Type", label(entry.kind)],
        ["Maintainer", entry.maintainer],
        ...(entry.license === undefined
          ? []
          : ([["License", entry.license]] as const)),
      ];
    }

    case "community": {
      return [
        ["Platform", label(entry.platform)],
        ["Run by", entry.official ? "The Effect team" : "The community"],
      ];
    }

    default: {
      return entry satisfies never;
    }
  }
};

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

/** `2026-11-29` as `29 Nov 2026`, the same on the server and every browser. */
export const formatDate = (isoDate: string) =>
  dateFormat.format(new Date(`${isoDate}T00:00:00Z`));
