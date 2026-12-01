import { Effect, Layer } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import { entryPath, markdownPath } from "#content/collections";
import type { Entry } from "#content/entry-schema";
import { matchesQuery, sortEntries } from "#content/listing";
import { DirectoryApi, EntryNotFound } from "#server/api";
import { absoluteUrl } from "#site";

const resource = (entry: Entry) => ({
  ...entry,
  markdownUrl: absoluteUrl(markdownPath(entryPath(entry))),
  pageUrl: absoluteUrl(entryPath(entry)),
});

interface ListQuery {
  readonly collection?: Entry["collection"] | undefined;
  readonly q?: string | undefined;
  readonly tag?: string | undefined;
}

const isListed = (entry: Entry, { collection, q, tag }: ListQuery) => {
  if (collection !== undefined && entry.collection !== collection) {
    return false;
  }

  if (tag !== undefined && !entry.tags.includes(tag)) {
    return false;
  }

  return matchesQuery(entry, q?.trim() ?? "");
};

export const apiLayer = (entries: readonly Entry[]) =>
  HttpApiBuilder.layer(DirectoryApi, {
    openapiPath: "/api/openapi.json",
  }).pipe(
    Layer.provide(
      HttpApiBuilder.group(DirectoryApi, "entries", (handlers) =>
        Effect.succeed(
          handlers.handleAll({
            get: ({ params }) => {
              const found = entries.find(
                (entry) =>
                  entry.collection === params.collection &&
                  entry.slug === params.slug
              );

              return found === undefined
                ? Effect.fail(new EntryNotFound(params))
                : Effect.succeed(resource(found));
            },
            list: ({ query }) => {
              const matching = sortEntries(
                entries.filter((entry) => isListed(entry, query)),
                "title"
              );

              return Effect.succeed({
                count: matching.length,
                entries: matching.map(resource),
              });
            },
          })
        )
      )
    )
  );
