/**
 * Every page the site publishes, with the words search engines, social cards
 * and Markdown readers need. The build derives its files from this list.
 */
import {
  collectionInfo,
  entryCollections,
  entryPath,
} from "#content/collections";
import type { CompiledEntry } from "#content/compile";
import type { Entry, PageEntry } from "#content/entry-schema";
import {
  entryMarkdown,
  homeMarkdown,
  listingMarkdown,
} from "#content/markdown";

export interface SitePage {
  readonly path: string;
  readonly title: string;
  readonly lastModified: string;
  readonly markdown: string;
}

export const homeTitleLines = ["Directory for", "to help you not"] as const;

const latest = (dates: readonly string[]) => dates.toSorted().at(-1) ?? "";

export const listedEntries = (
  documents: readonly CompiledEntry[]
): readonly Entry[] =>
  documents.flatMap(({ entry }) =>
    entry.collection === "pages" ? [] : [entry]
  );

export const standalonePages = (
  documents: readonly CompiledEntry[]
): readonly PageEntry[] =>
  documents.flatMap(({ entry }) =>
    entry.collection === "pages" ? [entry] : []
  );

export const sitePages = (
  documents: readonly CompiledEntry[]
): readonly SitePage[] => {
  const entries = listedEntries(documents);

  const home: SitePage = {
    lastModified: latest(entries.map((entry) => entry.addedAt)),
    markdown: homeMarkdown(entries),
    path: "/",
    title: `${homeTitleLines[0]} Effect ${homeTitleLines[1]} die`,
  };

  const listings = entryCollections.map((collection): SitePage => {
    const members = entries.filter((entry) => entry.collection === collection);

    return {
      lastModified: latest(members.map((entry) => entry.addedAt)),
      markdown: listingMarkdown(collection, entries),
      path: `/${collection}`,
      title: collectionInfo[collection].title,
    };
  });

  const documentPages = documents.map((compiled): SitePage => {
    const { entry } = compiled;

    return {
      lastModified:
        entry.collection === "pages" ? entry.updatedAt : entry.addedAt,
      markdown: entryMarkdown(compiled),
      path: entryPath(entry),
      title: entry.title,
    };
  });

  return [home, ...listings, ...documentPages];
};
