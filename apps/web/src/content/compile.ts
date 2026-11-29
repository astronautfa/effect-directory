/**
 * Turns one Markdown file into a validated entry and its parsed document tree.
 * It runs at build time only: the site never parses Markdown strings.
 */
import { collectionSchemas } from "@effect-directory/content/schema";
import type { Collection } from "@effect-directory/content/schema";
import { parseMarkdown } from "@tanstack/markdown";
import type { MarkdownDocument, MarkdownHeading } from "@tanstack/markdown";
import { calloutsExtension } from "@tanstack/markdown/extensions/callouts";
import { collectMarkdownHeadings } from "@tanstack/markdown/extensions/headings";
import { Effect, Option, Schema } from "effect";
import { parse as parseYaml } from "yaml";

import { entrySchemas } from "./entry-schema.ts";
import type { AnyEntry } from "./entry-schema.ts";

export class ContentError extends Schema.TaggedError<
  ContentError,
  { readonly brand: unique symbol }
>()("ContentError", { file: Schema.String, reason: Schema.String }) {
  override get message() {
    return `${this.file}: ${this.reason}`;
  }
}

export interface CompiledEntry<E extends AnyEntry = AnyEntry> {
  readonly entry: E;
  /** The body without front matter. */
  readonly markdown: string;
  readonly tree: MarkdownDocument;
  readonly headings: readonly MarkdownHeading[];
}

const frontMatter = /^---\r?\n(?<yaml>[\s\S]*?)\r?\n---(?:\r?\n|$)/u;

const isCollection = (value: string): value is Collection =>
  Object.hasOwn(collectionSchemas, value);

const FrontMatter = Schema.Record(Schema.String, Schema.Unknown);

/** The collection and slug in `…/entries/<collection>/<slug>.md`. */
const locate = (file: string) => {
  const [collection = "", name = ""] = file.split("/").slice(-2);

  return isCollection(collection) && name.endsWith(".md")
    ? Effect.succeed({ collection, slug: name.slice(0, -".md".length) })
    : Effect.fail(
        new ContentError({
          file,
          reason: `expected entries/<collection>/<slug>.md, with a collection of ${Object.keys(collectionSchemas).join(", ")}`,
        })
      );
};

export const compileEntry = Effect.fn("compileEntry")(function* compileEntry(
  file: string,
  source: string
) {
  const fail = (reason: string) => new ContentError({ file, reason });
  const { collection, slug } = yield* locate(file);

  const match = frontMatter.exec(source);

  if (match === null) {
    return yield* fail("missing YAML front matter between `---` lines");
  }

  const parsed = yield* Effect.try({
    catch: (error) => fail(`invalid YAML front matter: ${String(error)}`),
    try: () =>
      Schema.decodeUnknownOption(FrontMatter)(
        parseYaml(match.groups?.yaml ?? "")
      ),
  });

  if (Option.isNone(parsed)) {
    return yield* fail("front matter must be a list of `key: value` fields");
  }

  const data = parsed.value;

  for (const reserved of ["collection", "slug"]) {
    if (reserved in data) {
      return yield* fail(`\`${reserved}\` comes from the file path; remove it`);
    }
  }

  const entry: AnyEntry = yield* Schema.decodeUnknownEffect(
    entrySchemas[collection],
    { errors: "all", onExcessProperty: "error" }
  )({ ...data, collection, slug }).pipe(
    Effect.mapError((error) => fail(error.message))
  );

  const markdown = source.slice(match[0].length).trim();
  const tree = parseMarkdown(markdown, { extensions: [calloutsExtension()] });
  const headings = collectMarkdownHeadings(tree);

  if (headings.some((heading) => heading.level === 1)) {
    return yield* fail(
      "start headings at `##`; the page title is the only level one heading"
    );
  }

  return { entry, headings, markdown, tree } satisfies CompiledEntry;
});
