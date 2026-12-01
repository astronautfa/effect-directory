/** Search, filters and sort for a collection, driven by the URL. */
import type { EntryCollection } from "@effect-directory/content";
import type { ListFilterField } from "@effect-directory/ui/hooks/use-filters";
import { validateFilterSearch } from "@effect-directory/ui/lib/filter-search";
import type {
  FilterSearch,
  FilterSearchFields,
} from "@effect-directory/ui/lib/filter-search";
import type { Schema } from "effect";
import { entryByline, entryDate, label } from "#content/collections";
import type { Entry } from "#content/entry-schema";

const builtWithEffect = "built-with-effect";

const defaultSortOptions = ["featured", "newest", "title"] as const;
const productSortOptions = [...defaultSortOptions, "source"] as const;

export type SortOption = (typeof productSortOptions)[number];

export const sortOptionsFor = (collection: EntryCollection) =>
  collection === builtWithEffect ? productSortOptions : defaultSortOptions;

export const sortLabels = {
  featured: "Featured",
  newest: "Newest",
  source: "Open source first",
  title: "A to Z",
} as const satisfies Record<SortOption, string>;

export const facetKeys = [
  "category",
  "level",
  "format",
  "kind",
  "platform",
  "official",
  "source",
  "tag",
] as const;

export type FacetKey = (typeof facetKeys)[number];

export type ListingSearch = FilterSearch<FacetKey> & {
  readonly q?: string;
  readonly sort?: SortOption;
};

export const filterSearchFields = {
  category: { type: "option" },
  format: { type: "option" },
  kind: { type: "option" },
  level: { type: "option" },
  official: { type: "option" },
  platform: { type: "option" },
  source: { type: "option" },
  tag: { type: "multiOption" },
} as const satisfies FilterSearchFields<FacetKey>;

export const facetLabels = {
  category: "Category",
  format: "Format",
  kind: "Type",
  level: "Level",
  official: "Run by",
  platform: "Platform",
  source: "Source",
  tag: "Tag",
} as const satisfies Record<FacetKey, string>;

const collectionFacets = {
  [builtWithEffect]: ["source", "tag"],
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
  productSortOptions.some((option) => option === value);

/** A URL's query as the router parsed it, before any value is trusted. */
export type RawSearch = {
  readonly [K in keyof ListingSearch]?: Schema.Json | undefined;
};

/** Keeps the parameters this site understands and drops everything else. */
export const parseListingSearch = (raw: RawSearch): ListingSearch => {
  const filterParams = Object.fromEntries(
    facetKeys.flatMap((key) => {
      const value = raw[key];

      return isQueryValue(value) && value !== "" ? [[key, value]] : [];
    })
  );

  const search: { -readonly [K in keyof ListingSearch]: ListingSearch[K] } =
    validateFilterSearch(filterParams, filterSearchFields);

  const query = raw.q;

  if (isQueryValue(query)) {
    const value = textValue(query);

    if (value !== undefined) {
      search.q = value;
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

  if (key === "source") {
    return entry.collection === builtWithEffect ? [entry.source] : [];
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

/** The Erbium list fields for a collection, with options from the full catalog. */
export const fieldsFor = (
  collection: EntryCollection,
  entries: readonly Entry[]
) =>
  Object.fromEntries(
    collectionFacets[collection].map((key) => {
      const values = new Set(
        entries.flatMap((entry) => facetValues(entry, key))
      );

      const options = [...values]
        .map((value) => ({
          value,
          label: key === "tag" ? value : label(value),
        }))
        .toSorted((left, right) => left.label.localeCompare(right.label, "en"));

      const field: ListFilterField<Entry> = {
        ...filterSearchFields[key],
        label: facetLabels[key],
        options,
        value: (entry) => facetValues(entry, key),
      };

      return [key, field];
    })
  );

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

const isOpenSource = (entry: Entry) =>
  entry.collection === builtWithEffect && entry.source === "open-source";

const byTitle = (left: Entry, right: Entry) =>
  left.title.localeCompare(right.title, "en");

const comparators = {
  featured: (left: Entry, right: Entry) =>
    Number(right.featured === true) - Number(left.featured === true) ||
    byTitle(left, right),
  newest: (left: Entry, right: Entry) =>
    entryDate(right).value.localeCompare(entryDate(left).value) ||
    byTitle(left, right),
  source: (left: Entry, right: Entry) =>
    Number(isOpenSource(right)) - Number(isOpenSource(left)) ||
    byTitle(left, right),
  title: byTitle,
} as const satisfies Record<SortOption, (a: Entry, b: Entry) => number>;

export const sortEntries = <E extends Entry>(
  entries: readonly E[],
  sort: SortOption
): readonly E[] => entries.toSorted(comparators[sort]);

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
