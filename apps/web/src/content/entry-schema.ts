/** Entry front matter plus the identity the file path gives it. */
import {
  BuiltWithEffect,
  Community,
  Page,
  Project,
  Tool,
  Tutorial,
} from "@effect-directory/content";
import { Schema } from "effect";

const identified = <C extends string, F extends Schema.Struct.Fields>(
  collection: C,
  schema: Schema.Struct<F>
) =>
  Schema.Struct({
    ...schema.fields,
    collection: Schema.Literal(collection),
    slug: Schema.String.check(Schema.isPattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)),
  });

export const entrySchemas = {
  "built-with-effect": identified("built-with-effect", BuiltWithEffect),
  community: identified("community", Community),
  pages: identified("pages", Page),
  projects: identified("projects", Project),
  tools: identified("tools", Tool),
  tutorials: identified("tutorials", Tutorial),
} as const;

export type AnyEntry = (typeof entrySchemas)[keyof typeof entrySchemas]["Type"];

export type Entry = Exclude<AnyEntry, { readonly collection: "pages" }>;

export type PageEntry = Extract<AnyEntry, { readonly collection: "pages" }>;
