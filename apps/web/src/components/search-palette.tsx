import { Button, ButtonShortcut } from "@effect-directory/ui/components/button";
import {
  Command,
  CommandCollection,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@effect-directory/ui/components/command";
import { Icon } from "@effect-directory/ui/components/icon";
import { useHotkey } from "@tanstack/react-hotkeys";
import { ClientOnly, useNavigate } from "@tanstack/react-router";

import { entriesIn } from "../content/catalog.ts";
import {
  collectionInfo,
  entryByline,
  entryCollections,
} from "../content/collections.ts";
import type { Entry } from "../content/entry-schema.ts";
import { matchesQuery, sortEntries } from "../content/listing.ts";

const groups = entryCollections.map((collection) => ({
  items: sortEntries<Entry>(entriesIn(collection), "title"),
  label: collectionInfo[collection].title,
}));

const title = (entry: Entry) => entry.title;

export const SearchButton = ({ onClick }: { readonly onClick: () => void }) => (
  <>
    <Button
      aria-label="Search the directory"
      className="md:hidden"
      onClick={onClick}
      size="icon-sm"
      variant="outline"
    >
      <Icon name="search-01" />
    </Button>
    <Button
      aria-label="Search the directory"
      className="hidden md:inline-flex md:w-44 lg:w-56"
      onClick={onClick}
      size="sm"
      variant="outline"
    >
      <Icon data-icon="inline-start" name="search-01" />
      <span className="grow text-start">Search</span>
      {/* The label depends on the reader's platform, which prerendering cannot know. */}
      <ClientOnly>
        <ButtonShortcut hotkey="Mod+K" />
      </ClientOnly>
    </Button>
  </>
);

// The dialog suspends the page's hotkeys while it is open, so the shortcut that
// opened it is registered again inside it to close it.
// oxlint-disable-next-line sonarjs/function-name -- a component that renders nothing
const CloseHotkey = ({ onClose }: { readonly onClose: () => void }) => {
  useHotkey("Mod+K", onClose, { requireReset: true });

  return null;
};

export const SearchPalette = ({
  open,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) => {
  const navigate = useNavigate();

  const visit = async ({ collection, slug }: Entry) => {
    onOpenChange(false);
    await navigate({ params: { collection, slug }, to: "/$collection/$slug" });
  };

  return (
    <CommandDialog
      description="Search projects, tools, tutorials and community links."
      onOpenChange={onOpenChange}
      open={open}
      title="Search the directory"
    >
      <CloseHotkey
        onClose={() => {
          onOpenChange(false);
        }}
      />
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
                      void visit(entry);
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
    </CommandDialog>
  );
};
