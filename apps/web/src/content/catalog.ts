/** Every entry, compiled by the content Vite plugin. */
import type { EntryCollection } from "@effect-directory/content/schema";

import type { CompiledEntry } from "./compile.ts";
import type { Entry, PageEntry } from "./entry-schema.ts";

// Metadata ships with the app, for listings and search.
const metadata = import.meta.glob<Entry>(
  "../../../../packages/content/entries/{projects,tools,tutorials,community}/*.md",
  { eager: true, import: "default", query: "?meta" }
);

// Each document is its own chunk, loaded when its page is.
const documents = import.meta.glob<CompiledEntry>(
  "../../../../packages/content/entries/*/*.md",
  { import: "default", query: "?entry" }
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
  await documents[
    `../../../../packages/content/entries/${collection}/${slug}.md`
  ]?.();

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
