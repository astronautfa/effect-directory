/** The public, read only JSON API. */
import { Schema } from "effect";
import {
  HttpApi,
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiSchema,
  OpenApi,
} from "effect/http-api";
import { entryCollections } from "#content/collections";
import { entrySchemas } from "#content/entry-schema";

const published = <F extends Schema.Struct.Fields>(schema: Schema.Struct<F>) =>
  Schema.Struct({
    ...schema.fields,
    markdownUrl: Schema.String,
    pageUrl: Schema.String,
  });

export const EntryResource = Schema.Union([
  published(entrySchemas.projects),
  published(entrySchemas.tools),
  published(entrySchemas.tutorials),
  published(entrySchemas.community),
  published(entrySchemas["built-with-effect"]),
]);

export type EntryResource = typeof EntryResource.Type;

export const EntryList = Schema.Struct({
  count: Schema.Finite,
  entries: Schema.Array(EntryResource),
});

export class EntryNotFound extends Schema.TaggedError<
  EntryNotFound,
  { readonly brand: unique symbol }
>()("EntryNotFound", { collection: Schema.String, slug: Schema.String }) {}

const collection = Schema.Literals(entryCollections);

export class EntriesGroup extends HttpApiGroup.make("entries")
  .add(
    HttpApiEndpoint.get("list", "/entries", {
      query: {
        collection: Schema.optional(collection),
        q: Schema.optional(Schema.String),
        tag: Schema.optional(Schema.String),
      },
      success: EntryList,
    }),
    HttpApiEndpoint.get("get", "/entries/:collection/:slug", {
      error: EntryNotFound.pipe(HttpApiSchema.status(404)),
      params: { collection, slug: Schema.String },
      success: EntryResource,
    })
  )
  .prefix("/api") {}

export class DirectoryApi extends HttpApi.make("effect-directory")
  .add(EntriesGroup)
  .annotateMerge(
    OpenApi.annotations({
      description:
        "Read the collections and entries listed on Effect.directory.",
      title: "Effect.directory API",
      version: "1.0.0",
    })
  ) {}
