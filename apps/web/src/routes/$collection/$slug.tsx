import { Badge } from "@effect-directory/ui/components/badge";
import { Button } from "@effect-directory/ui/components/button";
import { Icon } from "@effect-directory/ui/components/icon";
import { Link } from "@effect-directory/ui/components/link";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { EntryGrid, EntryKind } from "../../components/entry-card.tsx";
import { Page } from "../../components/frame.tsx";
import { InstallCommand } from "../../components/install-command.tsx";
import { CopyMarkdown, MarkdownLink } from "../../components/page-actions.tsx";
import { Prose } from "../../components/prose.tsx";
import { TableOfContents } from "../../components/table-of-contents.tsx";
import { entries, loadEntry } from "../../content/catalog.ts";
import {
  collectionInfo,
  editUrl,
  entryDate,
  entryFacts,
  entryLinks,
  entryPath,
  formatDate,
  isEntryCollection,
  markdownPath,
} from "../../content/collections.ts";
import type { Entry } from "../../content/entry-schema.ts";
import { relatedEntries } from "../../content/listing.ts";
import { entryJsonLd, pageHead } from "../../seo/head.ts";

const EntryBadges = ({ entry }: { readonly entry: Entry }) => (
  <ul
    aria-label="Category and tags"
    className="flex flex-wrap items-center gap-1.5"
  >
    <li className="flex">
      <EntryKind entry={entry} />
    </li>
    {entry.tags.map((tag) => (
      <li className="flex" key={tag}>
        <Badge
          render={
            <Link
              params={{ collection: entry.collection }}
              search={{ tag }}
              to="/$collection"
            />
          }
          variant="outline"
        >
          {tag}
        </Badge>
      </li>
    ))}
  </ul>
);

const Header = ({ entry }: { readonly entry: Entry }) => (
  <header className="flex flex-col gap-4">
    <EntryBadges entry={entry} />
    <h1 className="text-display">{entry.title}</h1>
    <p className="text-subtitle font-normal text-muted-foreground">
      {entry.description}
    </p>
    {entry.collection === "tools" && entry.install !== undefined && (
      <InstallCommand command={entry.install} />
    )}
    <div className="flex flex-wrap items-center gap-2">
      {entryLinks(entry).map((link, index) => (
        <Button
          href={link.href}
          key={link.href}
          rel="noopener noreferrer"
          target="_blank"
          variant={index === 0 ? "default" : "outline"}
        >
          <Icon
            data-icon="inline-start"
            name={link.kind === "repository" ? "github" : "external-link"}
          />
          {link.label}
        </Button>
      ))}
    </div>
  </header>
);

const Details = ({ entry }: { readonly entry: Entry }) => {
  const date = entryDate(entry);

  const facts = entryFacts(entry).filter(
    ([name]) => !["Category", "Level", "Type", "Platform"].includes(name)
  );

  return (
    <section aria-labelledby="details-title" className="flex flex-col gap-3">
      <h2 className="text-control" id="details-title">
        Details
      </h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-caption">
        {facts.map(([name, value]) => (
          <div className="contents" key={name}>
            <dt className="text-muted-foreground">{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <dt className="text-muted-foreground">{date.label}</dt>
        <dd>
          <time dateTime={date.value}>{formatDate(date.value)}</time>
        </dd>
      </dl>
    </section>
  );
};

const EntryPageActions = ({ entry }: { readonly entry: Entry }) => {
  const markdown = markdownPath(entryPath(entry));

  return (
    <fieldset aria-label="Page actions" className="m-0 min-w-0 border-0 p-0">
      <div className="grid w-full gap-1 *:w-full *:justify-start">
        <MarkdownLink href={markdown} />
        <CopyMarkdown href={markdown} />
        <Button href={editUrl(entry)} size="sm" variant="ghost">
          <Icon data-icon="inline-start" name="pencil" />
          Edit on GitHub
        </Button>
      </div>
    </fieldset>
  );
};

const EntryPage = () => {
  const { entry, headings, tree } = Route.useLoaderData();
  const related = relatedEntries(entry, entries);

  return (
    <Page>
      <div className="flex flex-col gap-8">
        <div className="grid items-start gap-x-10 gap-y-6 md:grid-cols-[minmax(0,1fr)_14rem]">
          <article className="flex w-full max-w-3xl min-w-0 flex-col gap-8">
            <Header entry={entry} />
            <Prose tree={tree} />
            <div className="carve-top pt-6">
              <Details entry={entry} />
            </div>
          </article>
          <aside className="flex flex-col gap-4 md:sticky md:top-6">
            <div className="hidden empty:hidden md:block">
              <TableOfContents headings={headings} />
            </div>
            <EntryPageActions entry={entry} />
          </aside>
        </div>
        {related.length > 0 && (
          <section
            aria-labelledby="related-title"
            className="flex flex-col gap-4 carve-top pt-8"
          >
            <h2 className="text-title" id="related-title">
              Related {collectionInfo[entry.collection].title.toLowerCase()}
            </h2>
            <EntryGrid entries={related} heading="h3" />
          </section>
        )}
      </div>
    </Page>
  );
};

export const Route = createFileRoute("/$collection/$slug")({
  component: EntryPage,
  // The loader comes first: `head` infers its data from it.
  loader: async ({ params: { collection, slug } }) => {
    const document = isEntryCollection(collection)
      ? await loadEntry(collection, slug)
      : undefined;

    if (document === undefined) {
      throw notFound();
    }

    return document;
  },
  head: ({ loaderData }) => {
    if (loaderData === undefined) {
      return {};
    }

    const { entry } = loaderData;
    const path = entryPath(entry);

    return pageHead({
      path,
      description: entry.description,
      jsonLd: [entryJsonLd(entry)],
      title: entry.title,
      type: "article",
    });
  },
});
