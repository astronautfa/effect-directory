import { Button } from "@effect-directory/ui/components/button";
import { Icon } from "@effect-directory/ui/components/icon";
import { createFileRoute } from "@tanstack/react-router";
import { Fragment } from "react";
import { EntryGrid } from "#components/entry-card";
import { FrameRule, Page } from "#components/frame";
import { Hero } from "#components/hero";
import { entriesIn } from "#content/catalog";
import {
  collectionInfo,
  entryCollections,
  homeInfo,
} from "#content/collections";
import type { Entry } from "#content/entry-schema";
import { defaultSort, sortEntries } from "#content/listing";
import { pageHead, websiteJsonLd } from "#seo/head";

const shownPerCollection = 3;

const highlights = entryCollections.map((collection) => {
  const members: readonly Entry[] = entriesIn(collection);
  const featured = members.filter((entry) => entry.featured === true);

  return {
    collection,
    shown: sortEntries(featured, defaultSort).slice(0, shownPerCollection),
  };
});

const Home = () => (
  <>
    <Hero />
    {highlights.map(({ collection, shown }, index) => (
      <Fragment key={collection}>
        {index > 0 && <FrameRule />}
        <Page>
          <section
            aria-labelledby={`${collection}-title`}
            className="flex flex-col gap-4"
          >
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-title" id={`${collection}-title`}>
                {collectionInfo[collection].title}
              </h2>
              <Button
                params={{ collection }}
                size="sm"
                to="/$collection"
                variant="ghost"
              >
                View all
                <Icon data-icon="inline-end" name="arrow-right-01" />
              </Button>
            </div>
            <EntryGrid entries={shown} heading="h3" />
          </section>
        </Page>
      </Fragment>
    ))}
  </>
);

export const Route = createFileRoute("/")({
  component: Home,
  head: () =>
    pageHead({
      description: homeInfo.description,
      jsonLd: [websiteJsonLd()],
      path: "/",
      title: homeInfo.title,
    }),
});
