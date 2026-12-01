import { Button } from "@effect-directory/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@effect-directory/ui/components/empty";
import {
  useFilterSearch,
  useListFilters,
} from "@effect-directory/ui/hooks/use-filters";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useMemo } from "react";
import { EntryGrid } from "#components/entry-card";
import { Page } from "#components/frame";
import { ListingToolbar } from "#components/listing-toolbar";
import { entriesIn } from "#content/catalog";
import { collectionInfo, isEntryCollection } from "#content/collections";
import type { Entry } from "#content/entry-schema";
import {
  defaultSort,
  fieldsFor,
  filterSearchFields,
  matchesQuery,
  parseListingSearch,
  sortEntries,
  sortOptionsFor,
} from "#content/listing";
import type { FacetKey, ListingSearch } from "#content/listing";
import { breadcrumbJsonLd, collectionJsonLd, pageHead } from "#seo/head";

const Listing = () => {
  const { collection } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const members: readonly Entry[] = entriesIn(collection);

  const fields = useMemo(
    () => fieldsFor(collection, members),
    [collection, members]
  );

  const query = search.q?.trim() ?? "";

  const matching = useMemo(
    () => members.filter((entry) => matchesQuery(entry, query)),
    [members, query]
  );

  const info = collectionInfo[collection];

  const change = (patch: ListingSearch) => {
    void navigate({
      replace: true,
      resetScroll: false,
      search: (current) => parseListingSearch({ ...current, ...patch }),
    });
  };

  const filterSearch = useFilterSearch<FacetKey>({
    fields: filterSearchFields,
    onSearchChange: change,
    search,
  });

  const { filters, items } = useListFilters({
    ...filterSearch,
    fields,
    items: matching,
  });

  const sortOptions: readonly string[] = sortOptionsFor(collection);

  const sort =
    search.sort !== undefined && sortOptions.includes(search.sort)
      ? search.sort
      : defaultSort;

  const results = sortEntries(items, sort);

  return (
    <Page>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-title">{info.title}</h1>
          <p className="text-caption text-muted-foreground">
            {info.description}
          </p>
        </header>
        <ListingToolbar
          collection={collection}
          filters={filters}
          onChange={change}
          search={search}
          sort={sort}
        />
        <p aria-live="polite" className="sr-only">
          {results.length === members.length
            ? `${members.length} entries`
            : `${results.length} of ${members.length} entries`}
        </p>
        {results.length > 0 ? (
          <EntryGrid entries={results} heading="h2" />
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Nothing matches</EmptyTitle>
              <EmptyDescription>
                Try fewer words or remove a filter.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                params={{ collection }}
                to="/$collection"
                variant="outline"
              >
                Clear search and filters
              </Button>
            </EmptyContent>
          </Empty>
        )}
      </div>
    </Page>
  );
};

export const Route = createFileRoute("/$collection/")({
  component: Listing,
  validateSearch: parseListingSearch,
  // The loader comes before `head`, which infers its data from it.
  loader: ({ params: { collection } }) => {
    if (!isEntryCollection(collection)) {
      throw notFound();
    }

    return { collection };
  },
  head: ({ loaderData }) => {
    if (loaderData === undefined) {
      return {};
    }

    const { collection } = loaderData;
    const info = collectionInfo[collection];
    const path = `/${collection}`;

    return pageHead({
      path,
      description: info.description,
      jsonLd: [
        collectionJsonLd(
          collection,
          sortEntries<Entry>(entriesIn(collection), defaultSort)
        ),
        breadcrumbJsonLd([{ name: info.title, path }]),
      ],
      title: info.title,
    });
  },
});
