import { Badge } from "@effect-directory/ui/components/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@effect-directory/ui/components/card";
import { Link } from "@effect-directory/ui/components/link";
import { label } from "#content/collections";
import type { Entry } from "#content/entry-schema";

const levelVariants = {
  advanced: "tag-red",
  beginner: "tag-green",
  intermediate: "tag-yellow",
} as const;

const entryKind = (entry: Entry) => {
  switch (entry.collection) {
    case "projects": {
      return { value: entry.category, variant: "tag-purple" } as const;
    }

    case "tutorials": {
      return {
        value: entry.level,
        variant: levelVariants[entry.level],
      } as const;
    }

    case "tools": {
      return { value: entry.kind, variant: "tag-blue" } as const;
    }

    case "built-with-effect": {
      return { value: entry.sector, variant: "tag-orange" } as const;
    }

    case "community": {
      return { value: entry.platform, variant: "tag-cyan" } as const;
    }

    default: {
      return entry satisfies never;
    }
  }
};

export const EntryKind = ({ entry }: { readonly entry: Entry }) => {
  const { value, variant } = entryKind(entry);

  return <Badge variant={variant}>{label(value)}</Badge>;
};

export const ProductBadges = ({ entry }: { readonly entry: Entry }) => {
  if (entry.collection !== "built-with-effect") {
    return null;
  }

  return (
    <>
      <li>
        <Badge
          variant={entry.source === "open-source" ? "tag-blue" : "tag-gray"}
        >
          {label(entry.source)}
        </Badge>
      </li>
      {entry.careersUrl !== undefined && (
        <li>
          <Badge statusIcon variant="success">
            Hiring
          </Badge>
        </li>
      )}
    </>
  );
};

export const EntryCard = ({
  entry,
  heading: Heading,
}: {
  readonly entry: Entry;
  readonly heading: "h2" | "h3";
}) => {
  const { value } = entryKind(entry);

  return (
    <li className="flex">
      {/* oxlint-disable-next-line shadcn/no-restyle -- the stretched link drives the panel's surface tint and focus outline */}
      <Card className="relative w-full hover:not-active:[--surface-tint:var(--surface-hover-tint)] active:[--surface-tint:var(--surface-press-tint)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
        <CardHeader>
          <Heading className="text-subtitle">
            <Link
              className="after:absolute after:inset-0"
              params={{ collection: entry.collection, slug: entry.slug }}
              to="/$collection/$slug"
            >
              {entry.title}
            </Link>
          </Heading>
          <CardDescription>{entry.description}</CardDescription>
        </CardHeader>
        <CardContent className="mt-auto">
          <ul
            aria-label="Tags"
            className="flex flex-wrap items-center gap-1.5 *:flex"
          >
            <li>
              <EntryKind entry={entry} />
            </li>
            <ProductBadges entry={entry} />
            {entry.tags
              .filter((tag) => tag.toLowerCase() !== value)
              .slice(0, 3)
              .map((tag) => (
                <li key={tag}>
                  <Badge variant="outline">{tag}</Badge>
                </li>
              ))}
          </ul>
        </CardContent>
      </Card>
    </li>
  );
};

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
