/** Search, filters and sort for a collection, driven by the URL. */
import type { EntryCollection } from "@effect-directory/content/schema";
import type { Schema } from "effect";

import { entryByline, entryDate, label } from "./collections.ts";
import type { Entry } from "./entry-schema.ts";

export const sortOptions = ["featured", "newest", "title"] as const;

export type SortOption = (typeof sortOptions)[number];

export const sortLabels = {
  featured: "Featured",
  newest: "Newest",
  title: "A to Z",
} as const satisfies Record<SortOption, string>;

export const facetKeys = [
  "category",
  "level",
  "format",
  "kind",
  "platform",
  "official",
  "tag",
] as const;

export type FacetKey = (typeof facetKeys)[number];

export type ListingSearch = {
  readonly [K in FacetKey]?: string;
} & {
  readonly q?: string;
  readonly sort?: SortOption;
};

export const facetLabels = {
  category: "Category",
  format: "Format",
  kind: "Type",
  level: "Level",
  official: "Run by",
  platform: "Platform",
  tag: "Tag",
} as const satisfies Record<FacetKey, string>;

const collectionFacets = {
  community: ["platform", "official", "tag"],
  projects: ["category", "tag"],
  tools: ["kind", "tag"],
  tutorials: ["level", "format", "tag"],
} as const satisfies Record<EntryCollection, readonly FacetKey[]>;

export const defaultSort: SortOption = "featured";

const maximumLength = 80;

// The router reads `?q=2` as a number and `?official=true` as a boolean.
const isQueryValue = (
  value: Schema.Json | undefined
): value is string | number | boolean =>
  typeof value === "string" ||
  typeof value === "number" ||
  typeof value === "boolean";

const textValue = (value: string | number | boolean) => {
  const text = String(value).slice(0, maximumLength);

  return text === "" ? undefined : text;
};

const isSort = (value: unknown): value is SortOption =>
  sortOptions.some((option) => option === value);

/** A URL's query as the router parsed it, before any value is trusted. */
export type RawSearch = {
  readonly [K in keyof ListingSearch]?: Schema.Json | undefined;
};

/** Keeps the parameters this site understands and drops everything else. */
export const parseListingSearch = (raw: RawSearch): ListingSearch => {
  const search: { -readonly [K in keyof ListingSearch]: ListingSearch[K] } = {};

  for (const key of ["q", ...facetKeys] as const) {
    const given = raw[key];
    const value = isQueryValue(given) ? textValue(given) : undefined;

    if (value !== undefined) {
      search[key] = value;
    }
  }

  if (isSort(raw.sort)) {
    search.sort = raw.sort;
  }

  return search;
};

/** The values an entry has for a filter. */
export const facetValues = (entry: Entry, key: FacetKey): readonly string[] => {
  if (key === "tag") {
    return entry.tags;
  }

  if (key === "official") {
    if (entry.collection !== "community") {
      return [];
    }

    return [entry.official ? "official" : "community"];
  }

  if (key === "category") {
    return entry.collection === "projects" ? [entry.category] : [];
  }

  if (key === "platform") {
    return entry.collection === "community" ? [entry.platform] : [];
  }

  if (key === "kind") {
    return entry.collection === "tools" ? [entry.kind] : [];
  }

  if (entry.collection !== "tutorials") {
    return [];
  }

  return [key === "level" ? entry.level : entry.format];
};

export interface Facet {
  readonly key: FacetKey;
  readonly label: string;
  readonly options: readonly {
    readonly count: number;
    readonly label: string;
    readonly value: string;
  }[];
}

/** The filters a collection offers, with the values its entries really have. */
export const facetsFor = (
  collection: EntryCollection,
  entries: readonly Entry[]
): readonly Facet[] =>
  collectionFacets[collection].map((key) => {
    const counts = new Map<string, number>();

    for (const entry of entries) {
      for (const value of facetValues(entry, key)) {
        counts.set(value, (counts.get(value) ?? 0) + 1);
      }
    }

    const options = [...counts]
      .map(([value, count]) => ({
        count,
        value,
        label: key === "tag" ? value : label(value),
      }))
      .toSorted((left, right) => left.label.localeCompare(right.label, "en"));

    return { key, options, label: facetLabels[key] };
  });

const searchableText = (entry: Entry) =>
  [
    entry.title,
    entry.description,
    entryByline(entry),
    ...entry.tags,
    entry.collection === "projects" ? entry.category : "",
    entry.collection === "tools" ? label(entry.kind) : "",
  ]
    .join(" ")
    .toLowerCase();

/** Every word of the query has to appear somewhere in the entry. */
export const matchesQuery = (entry: Entry, query: string) => {
  const text = searchableText(entry);

  return query
    .toLowerCase()
    .split(/\s+/u)
    .every((word) => text.includes(word));
};

const byTitle = (left: Entry, right: Entry) =>
  left.title.localeCompare(right.title, "en");

const comparators = {
  featured: (left: Entry, right: Entry) =>
    Number(right.featured === true) - Number(left.featured === true) ||
    byTitle(left, right),
  newest: (left: Entry, right: Entry) =>
    entryDate(right).value.localeCompare(entryDate(left).value) ||
    byTitle(left, right),
  title: byTitle,
} as const satisfies Record<SortOption, (a: Entry, b: Entry) => number>;

export const sortEntries = <E extends Entry>(
  entries: readonly E[],
  sort: SortOption
): readonly E[] => entries.toSorted(comparators[sort]);

const hasFacetValue = (entry: Entry, key: FacetKey, wanted: string) =>
  facetValues(entry, key).includes(wanted);

export const applyListing = <E extends Entry>(
  collection: EntryCollection,
  entries: readonly E[],
  search: ListingSearch
): readonly E[] => {
  const matching = entries.filter(
    (entry) =>
      matchesQuery(entry, search.q?.trim() ?? "") &&
      collectionFacets[collection].every((key) => {
        const wanted = search[key];

        return wanted === undefined || hasFacetValue(entry, key, wanted);
      })
  );

  return sortEntries(matching, search.sort ?? defaultSort);
};

/** Whether a URL asks for something other than the prerendered listing. */
export const isFiltered = (search: ListingSearch) =>
  Object.keys(search).length > 0;

/** Entries of the same collection that share the most tags. */
export const relatedEntries = (
  entry: Entry,
  entries: readonly Entry[],
  limit = 3
) => {
  const tags = new Set(entry.tags);

  return entries
    .flatMap((other) => {
      if (other.collection !== entry.collection || other.slug === entry.slug) {
        return [];
      }

      const shared = other.tags.filter((tag) => tags.has(tag)).length;

      return shared > 0 ? [{ other, shared }] : [];
    })
    .toSorted(
      (left, right) =>
        right.shared - left.shared || byTitle(left.other, right.other)
    )
    .slice(0, limit)
    .map(({ other }) => other);
};
