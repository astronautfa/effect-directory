/** The Markdown version of every page, and the `llms.txt` files. */
import type { EntryCollection } from "@effect-directory/content";
import {
  collectionInfo,
  entryCollections,
  entryDate,
  entryFacts,
  entryLinks,
  entryPath,
  homeInfo,
  markdownPath,
  sourceFile,
} from "#content/collections";
import type { CompiledEntry } from "#content/compile";
import type { Entry, PageEntry } from "#content/entry-schema";
import { defaultSort, sortEntries } from "#content/listing";
import { absoluteUrl, site } from "#site";

const markdownUrl = (path: string) => absoluteUrl(markdownPath(path));

// Root relative links have to survive being read away from the site.
const absoluteLinks = (markdown: string) =>
  markdown.replaceAll("](/", `](${site.url}/`);

const document = (...blocks: readonly string[]) =>
  `${blocks.filter((block) => block !== "").join("\n\n")}\n`;

const list = (lines: readonly string[]) => lines.join("\n");

const entryLine = (entry: Entry) =>
  `- [${entry.title}](${markdownUrl(entryPath(entry))}): ${entry.description}`;

export const entryMarkdown = ({
  entry,
  markdown,
}: Pick<CompiledEntry, "entry" | "markdown">) => {
  const path = entryPath(entry);

  const details: readonly (readonly [string, string])[] =
    entry.collection === "pages"
      ? [["Updated", entry.updatedAt]]
      : [
          ["Collection", collectionInfo[entry.collection].title],
          ...entryLinks(entry).map(
            (link) =>
              [
                link.kind === "repository" ? "Repository" : "Link",
                link.href,
              ] as const
          ),
          ...entryFacts(entry),
          ...(entry.collection === "tools" && entry.install !== undefined
            ? ([["Install", `\`${entry.install}\``]] as const)
            : []),
          [entryDate(entry).label, entryDate(entry).value],
          ["Tags", entry.tags.join(", ")],
        ];

  return document(
    `# ${entry.title}`,
    `> ${entry.description}`,
    list(
      [
        ...details,
        ["Page", absoluteUrl(path)] as const,
        [
          "Source",
          `${site.repository}/blob/main/${sourceFile(entry)}`,
        ] as const,
      ].map(([name, value]) => `- ${name}: ${value}`)
    ),
    absoluteLinks(markdown)
  );
};

export const listingMarkdown = (
  collection: EntryCollection,
  entries: readonly Entry[]
) => {
  const info = collectionInfo[collection];

  return document(
    `# ${info.title}`,
    `> ${info.description}`,
    list(
      sortEntries(
        entries.filter((entry) => entry.collection === collection),
        defaultSort
      ).map(entryLine)
    )
  );
};

export const homeMarkdown = (entries: readonly Entry[]) =>
  document(
    `# ${site.name}`,
    `> ${homeInfo.description}`,
    "## Collections",
    list(
      entryCollections.map((collection) => {
        const info = collectionInfo[collection];

        const count = entries.filter(
          (entry) => entry.collection === collection
        ).length;

        const url = markdownUrl(`/${collection}`);

        return `- [${info.title}](${url}) (${count}): ${info.description}`;
      })
    ),
    "## For agents",
    list([
      `- Index of every page: ${absoluteUrl("/llms.txt")}`,
      `- Everything in one file: ${absoluteUrl("/llms-full.txt")}`,
      `- JSON API: ${absoluteUrl("/api/entries")} (OpenAPI: ${absoluteUrl("/api/openapi.json")})`,
    ])
  );

const pageLine = (page: PageEntry) =>
  `- [${page.title}](${markdownUrl(entryPath(page))}): ${page.description}`;

/** https://llmstxt.org */
export const llmsIndex = (
  entries: readonly Entry[],
  pages: readonly PageEntry[]
) =>
  document(
    `# ${site.name}`,
    `> ${homeInfo.description}`,
    `Every page has a Markdown version: add \`.md\` to its URL, or request it with \`Accept: text/markdown\`. The JSON API is described at ${absoluteUrl("/api/openapi.json")}, and ${absoluteUrl("/llms-full.txt")} holds every entry in one file. This is a community site, not an official Effect resource.`,
    ...entryCollections.flatMap((collection) => [
      `## ${collectionInfo[collection].title}`,
      list(
        sortEntries(
          entries.filter((entry) => entry.collection === collection),
          defaultSort
        ).map(entryLine)
      ),
    ]),
    "## Optional",
    list(pages.map(pageLine))
  );

export const llmsFull = (
  documents: readonly Pick<CompiledEntry, "entry" | "markdown">[]
) => documents.map((compiled) => entryMarkdown(compiled)).join("\n---\n\n");

export const notFoundMarkdown = document(
  "# Page not found",
  `Every page of ${site.name} is listed in ${absoluteUrl("/llms.txt")}.`
);
