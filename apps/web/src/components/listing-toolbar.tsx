import type { EntryCollection } from "@effect-directory/content";
import { FilterFacets } from "@effect-directory/ui/components/blocks/filters";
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
import type { Filters } from "@effect-directory/ui/lib/filter-rules";
import { collectionInfo } from "#content/collections";
import { defaultSort, sortLabels, sortOptionsFor } from "#content/listing";
import type { ListingSearch, SortOption } from "#content/listing";

export const ListingToolbar = ({
  collection,
  filters,
  search,
  sort,
  onChange,
}: {
  readonly collection: EntryCollection;
  readonly filters: Filters;
  readonly search: ListingSearch;
  readonly sort: SortOption;
  readonly onChange: (patch: ListingSearch) => void;
}) => {
  const { title } = collectionInfo[collection];
  const sortOptions = sortOptionsFor(collection);

  return (
    <search>
      {/* Submitting without JavaScript still searches, through the URL. */}
      <form
        action={`/${collection}`}
        className="flex flex-col gap-2 lg:flex-row lg:items-start"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <InputGroup className="lg:min-w-0 lg:flex-1">
          <InputGroupAddon>
            <Icon name="search-01" />
          </InputGroupAddon>
          <InputGroupInput
            aria-label={`Search ${title.toLowerCase()}`}
            autoComplete="off"
            key={collection}
            maxLength={80}
            name="q"
            onChange={(event) => {
              onChange({ q: event.currentTarget.value || undefined });
            }}
            placeholder={`Search ${title.toLowerCase()}…`}
            type="search"
            value={search.q ?? ""}
          />
        </InputGroup>
        <div className="flex flex-wrap items-center gap-2">
          <FilterFacets filters={filters} size="default" />
          <Select
            items={sortOptions.map((option) => ({
              label: sortLabels[option],
              value: option,
            }))}
            onValueChange={(next) => {
              onChange({
                sort: next === null || next === defaultSort ? undefined : next,
              });
            }}
            value={sort}
          >
            <SelectTrigger aria-label="Sort order">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {sortOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {sortLabels[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </form>
    </search>
  );
};
