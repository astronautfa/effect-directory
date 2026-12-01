/** What each collection is called and where its pages live. */
import type { EntryCollection } from "@effect-directory/content";
import type { AnyEntry, Entry } from "#content/entry-schema";
import { site } from "#site";

const builtWithEffect = "built-with-effect";

export const entryCollections = [
  "projects",
  "tools",
  "tutorials",
  "community",
  builtWithEffect,
] as const satisfies readonly EntryCollection[];

export const isEntryCollection = (value: string): value is EntryCollection =>
  entryCollections.some((collection) => collection === value);

export const collectionInfo = {
  [builtWithEffect]: {
    description: "Products that use Effect in their core systems.",
    singular: "Product",
    title: "Built with Effect",
  },
  community: {
    description: "Places to meet and follow the Effect community.",
    singular: "Community",
    title: "Community",
  },
  projects: {
    description: "Libraries and applications built with Effect.",
    singular: "Project",
    title: "Projects",
  },
  tools: {
    description: "Developer tools for working with Effect.",
    singular: "Tool",
    title: "Tools",
  },
  tutorials: {
    description: "Guides, courses, and videos for learning Effect.",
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
  "closed-source": "Closed source",
  community: "Community run",
  docs: "Documentation",
  github: "GitHub",
  linkedin: "LinkedIn",
  "mcp-server": "MCP server",
  official: "Official",
  "open-source": "Open source",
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

    case builtWithEffect: {
      return entry.sector;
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
  readonly kind: "careers" | "repository" | "website";
  readonly label: string;
}

const visitWebsite = "Visit website";

const websiteLabel = {
  [builtWithEffect]: visitWebsite,
  community: "Open",
  projects: visitWebsite,
  tools: visitWebsite,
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

  if (entry.collection === builtWithEffect && entry.careersUrl !== undefined) {
    links.push({
      href: entry.careersUrl,
      kind: "careers",
      label: "View open roles",
    });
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

    case builtWithEffect: {
      return [
        ["Sector", entry.sector],
        ["Source model", label(entry.source)],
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
