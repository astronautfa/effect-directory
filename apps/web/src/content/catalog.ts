/** Every entry, compiled by the content Vite plugin. */
import type { EntryCollection } from "@effect-directory/content";
import type { CompiledEntry } from "#content/compile";
import type { Entry, PageEntry } from "#content/entry-schema";

// Metadata ships with the app, for listings and search.
const metadata = import.meta.glob<Entry>(
  "#content-entries/{projects,tools,tutorials,community,built-with-effect}/*.md",
  { eager: true, import: "default", query: "?meta" }
);

// Each document is its own chunk, loaded when its page is.
const documents = import.meta.glob<CompiledEntry>("#content-entries/*/*.md", {
  import: "default",
  query: "?entry",
});

const documentsByEntry = new Map(
  Object.entries(documents).map(([path, load]) => [
    path.split("/").slice(-2).join("/"),
    load,
  ])
);

export const entries: readonly Entry[] = Object.values(metadata);

export const entriesIn = <C extends EntryCollection>(collection: C) =>
  entries.filter(
    (entry): entry is Extract<Entry, { readonly collection: C }> =>
      entry.collection === collection
  );

export const findEntry = (collection: string, slug: string) =>
  entries.find(
    (entry) => entry.collection === collection && entry.slug === slug
  );

const loadDocument = async (collection: string, slug: string) =>
  await documentsByEntry.get(`${collection}/${slug}.md`)?.();

const isPage = (
  document: CompiledEntry
): document is CompiledEntry<PageEntry> =>
  document.entry.collection === "pages";

const isEntryDocument = (
  document: CompiledEntry
): document is CompiledEntry<Entry> => !isPage(document);

export const loadEntry = async (collection: EntryCollection, slug: string) => {
  const document = await loadDocument(collection, slug);

  return document !== undefined && isEntryDocument(document)
    ? document
    : undefined;
};

export const loadPage = async (slug: string) => {
  const document = await loadDocument("pages", slug);

  return document !== undefined && isPage(document) ? document : undefined;
};
