/**
 * Every page the site publishes, with the words search engines, social cards
 * and Markdown readers need. The build derives its files from this list.
 */
import { site } from "../site.ts";
import {
  collectionInfo,
  entryCollections,
  entryPath,
  homeInfo,
} from "./collections.ts";
import type { CompiledEntry } from "./compile.ts";
import type { Entry, PageEntry } from "./entry-schema.ts";
import { entryMarkdown, homeMarkdown, listingMarkdown } from "./markdown.ts";

export interface SitePage {
  readonly path: string;
  readonly title: string;
  readonly description: string;
  /** The line above the title on the page's social card. */
  readonly eyebrow: string;
  readonly tags: readonly string[];
  readonly lastModified: string;
  readonly markdown: string;
}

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
    description: homeInfo.description,
    eyebrow: "The Effect-TS ecosystem",
    lastModified: latest(entries.map((entry) => entry.addedAt)),
    markdown: homeMarkdown(entries),
    path: "/",
    tags: [...entryCollections],
    title: "Directory for Effect to help you not die",
  };

  const listings = entryCollections.map((collection): SitePage => {
    const members = entries.filter((entry) => entry.collection === collection);

    return {
      description: collectionInfo[collection].description,
      eyebrow: `${members.length} ${members.length === 1 ? "entry" : "entries"}`,
      lastModified: latest(members.map((entry) => entry.addedAt)),
      markdown: listingMarkdown(collection, entries),
      path: `/${collection}`,
      tags: [],
      title: collectionInfo[collection].title,
    };
  });

  const documentPages = documents.map((compiled): SitePage => {
    const { entry } = compiled;

    return {
      description: entry.description,
      eyebrow:
        entry.collection === "pages"
          ? site.name
          : collectionInfo[entry.collection].singular,
      lastModified:
        entry.collection === "pages" ? entry.updatedAt : entry.addedAt,
      markdown: entryMarkdown(compiled),
      path: entryPath(entry),
      tags: entry.collection === "pages" ? [] : entry.tags,
      title: entry.title,
    };
  });

  return [home, ...listings, ...documentPages];
};
