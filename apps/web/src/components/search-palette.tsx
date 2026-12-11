import { Button } from "@effect-directory/ui/components/button";
import {
  Command,
  CommandCollection,
  CommandDialogPanel,
  CommandDialogShortcut,
  CommandDialogTrigger,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@effect-directory/ui/components/command";
import { Icon } from "@effect-directory/ui/components/icon";
import { ClientOnly, useNavigate } from "@tanstack/react-router";
import { entriesIn } from "#content/catalog";
import {
  collectionInfo,
  entryByline,
  entryCollections,
} from "#content/collections";
import type { Entry } from "#content/entry-schema";
import { matchesQuery, sortEntries } from "#content/listing";

const groups = entryCollections.map((collection) => ({
  items: sortEntries<Entry>(entriesIn(collection), "title"),
  label: collectionInfo[collection].title,
}));

const title = (entry: Entry) => entry.title;

/** Opens the palette around it. */
export const SearchButton = () => (
  <>
    <CommandDialogTrigger
      aria-label="Search the directory"
      className="md:hidden"
      render={<Button size="icon-sm" variant="outline" />}
    >
      <Icon name="search-01" />
    </CommandDialogTrigger>
    <CommandDialogTrigger
      aria-label="Search the directory"
      className="hidden md:inline-flex md:w-44 lg:w-56"
      render={<Button size="sm" variant="outline" />}
    >
      <Icon data-icon="inline-start" name="search-01" />
      <span className="grow text-start">Search</span>
      {/* The label depends on the reader's platform, which prerendering cannot know. */}
      <ClientOnly>
        <CommandDialogShortcut />
      </ClientOnly>
    </CommandDialogTrigger>
  </>
);

export const SearchPalette = () => {
  const navigate = useNavigate();

  return (
    <CommandDialogPanel
      description="Search the directory."
      title="Search the directory"
    >
      <Command filter={matchesQuery} items={groups} itemToStringValue={title}>
        <CommandInput
          aria-label="Search the directory"
          placeholder="Search the directory…"
        />
        <CommandEmpty>Nothing matches that search.</CommandEmpty>
        <CommandList>
          {(group: (typeof groups)[number]) => (
            <CommandGroup items={group.items} key={group.label}>
              <CommandGroupLabel>{group.label}</CommandGroupLabel>
              <CommandCollection>
                {(entry: Entry) => (
                  <CommandItem
                    key={`${entry.collection}/${entry.slug}`}
                    onClick={() => {
                      void navigate({
                        params: {
                          collection: entry.collection,
                          slug: entry.slug,
                        },
                        to: "/$collection/$slug",
                      });
                    }}
                    value={entry}
                  >
                    <span className="flex min-w-0 flex-1 items-center justify-between gap-4">
                      <span className="truncate">{entry.title}</span>
                      <span className="shrink-0 text-muted-foreground">
                        {entryByline(entry)}
                      </span>
                    </span>
                  </CommandItem>
                )}
              </CommandCollection>
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialogPanel>
  );
};
