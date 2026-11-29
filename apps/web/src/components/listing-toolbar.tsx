import type { EntryCollection } from "@effect-directory/content/schema";
import { Button } from "@effect-directory/ui/components/button";
import { Icon } from "@effect-directory/ui/components/icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@effect-directory/ui/components/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@effect-directory/ui/components/select";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@effect-directory/ui/components/toggle-group";
import { useEffect, useRef } from "react";

import { collectionInfo } from "../content/collections.ts";
import {
  defaultSort,
  isFiltered,
  sortLabels,
  sortOptions,
} from "../content/listing.ts";
import type { Facet, ListingSearch } from "../content/listing.ts";

const everything = "*";

const FacetSelect = ({
  facet,
  value,
  onChange,
}: {
  readonly facet: Facet;
  readonly value: string | undefined;
  readonly onChange: (value: string | undefined) => void;
}) => {
  const items = [
    { label: `${facet.label}: all`, value: everything },
    ...facet.options.map((option) => ({
      label: option.label,
      value: option.value,
    })),
  ];

  return (
    <Select
      items={items}
      onValueChange={(next) => {
        onChange(next === null || next === everything ? undefined : next);
      }}
      value={value ?? everything}
    >
      <SelectTrigger aria-label={facet.label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export const ListingToolbar = ({
  collection,
  facets,
  search,
  onChange,
}: {
  readonly collection: EntryCollection;
  readonly facets: readonly Facet[];
  readonly search: ListingSearch;
  readonly onChange: (patch: ListingSearch) => void;
}) => {
  const input = useRef<HTMLInputElement>(null);
  const { title } = collectionInfo[collection];
  const sort = search.sort ?? defaultSort;

  // The field is the source of truth while someone types in it. Navigation
  // from elsewhere, such as the back button, writes the URL's query into it.
  useEffect(() => {
    const field = input.current;

    if (field !== null && document.activeElement !== field) {
      field.value = search.q ?? "";
    }
  }, [search.q]);

  return (
    <search>
      {/* Submitting without JavaScript still searches, through the URL. */}
      <form
        action={`/${collection}`}
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <InputGroup>
          <InputGroupAddon>
            <Icon name="search-01" />
          </InputGroupAddon>
          <InputGroupInput
            aria-label={`Search ${title.toLowerCase()}`}
            autoComplete="off"
            defaultValue={search.q}
            key={collection}
            maxLength={80}
            name="q"
            onChange={(event) => {
              onChange({ q: event.currentTarget.value || undefined });
            }}
            placeholder={`Search ${title.toLowerCase()}…`}
            ref={input}
            type="search"
          />
        </InputGroup>
        <div className="flex flex-wrap items-center gap-2">
          {facets.map((facet) => (
            <FacetSelect
              facet={facet}
              key={facet.key}
              onChange={(value) => {
                onChange({ [facet.key]: value });
              }}
              value={search[facet.key]}
            />
          ))}
          {isFiltered(search) && (
            <Button
              onClick={() => {
                if (input.current !== null) {
                  input.current.value = "";
                }
              }}
              params={{ collection }}
              size="sm"
              to="/$collection"
              variant="ghost"
            >
              <Icon data-icon="inline-start" name="x" />
              Clear
            </Button>
          )}
          <ToggleGroup
            aria-label="Sort order"
            className="ms-auto"
            onValueChange={(values) => {
              const next = sortOptions.find((option) => option === values[0]);

              if (next !== undefined) {
                onChange({
                  sort: next === defaultSort ? undefined : next,
                });
              }
            }}
            size="sm"
            value={[sort]}
            variant="outline"
          >
            {sortOptions.map((option) => (
              <ToggleGroupItem key={option} value={option}>
                {sortLabels[option]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </form>
    </search>
  );
};
