import { Badge } from "@effect-directory/ui/components/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@effect-directory/ui/components/card";
import { Icon } from "@effect-directory/ui/components/icon";
import { Link } from "@effect-directory/ui/components/link";

import { entryByline, label } from "../content/collections.ts";
import type { Entry } from "../content/entry-schema.ts";

const levelVariants = {
  advanced: "tag-red",
  beginner: "tag-green",
  intermediate: "tag-yellow",
} as const;

/** The one fact that most distinguishes an entry within its collection. */
export const EntryKind = ({ entry }: { readonly entry: Entry }) => {
  switch (entry.collection) {
    case "projects": {
      return <Badge variant="tag-purple">{label(entry.category)}</Badge>;
    }

    case "tutorials": {
      return (
        <Badge variant={levelVariants[entry.level]}>{label(entry.level)}</Badge>
      );
    }

    case "tools": {
      return <Badge variant="tag-blue">{label(entry.kind)}</Badge>;
    }

    case "community": {
      return <Badge variant="tag-cyan">{label(entry.platform)}</Badge>;
    }

    default: {
      return entry satisfies never;
    }
  }
};

const Byline = ({ entry }: { readonly entry: Entry }) => {
  if (entry.collection === "community") {
    return <span>{entry.official ? "Official" : "Community run"}</span>;
  }

  return <span className="truncate">{entryByline(entry)}</span>;
};

export const EntryCard = ({
  entry,
  heading: Heading,
}: {
  readonly entry: Entry;
  readonly heading: "h2" | "h3";
}) => (
  <li className="flex">
    {/* oxlint-disable-next-line shadcn/no-restyle -- the whole card is one link, so it shows hover and focus */}
    <Card className="relative w-full transition-colors focus-within:bg-accent/40 hover:bg-accent/40">
      <CardHeader>
        <div className="flex min-w-0 items-center gap-2 text-control-sm text-muted-foreground">
          <EntryKind entry={entry} />
          <Byline entry={entry} />
          {entry.featured === true && (
            <span className="ms-auto flex">
              <Icon className="size-3.5" name="star" />
              <span className="sr-only">Featured</span>
            </span>
          )}
        </div>
        <Heading className="mt-2 text-subtitle">
          {/* The pseudo element makes the whole card the link's target. */}
          <Link
            className="after:absolute after:inset-0"
            params={{ collection: entry.collection, slug: entry.slug }}
            to="/$collection/$slug"
          >
            {entry.title}
          </Link>
        </Heading>
        <CardDescription className="mt-2">{entry.description}</CardDescription>
      </CardHeader>
      <CardContent className="mt-auto">
        <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
          {entry.tags.slice(0, 4).map((tag) => (
            <li key={tag}>
              <Badge variant="outline">{tag}</Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  </li>
);

export const EntryGrid = ({
  entries,
  heading,
}: {
  readonly entries: readonly Entry[];
  readonly heading: "h2" | "h3";
}) => (
  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {entries.map((entry) => (
      <EntryCard
        entry={entry}
        heading={heading}
        key={`${entry.collection}/${entry.slug}`}
      />
    ))}
  </ul>
);
