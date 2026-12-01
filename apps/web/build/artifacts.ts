/** Every file the build publishes besides the app: path to contents. */
import type { FileSystem } from "effect";
import { Effect } from "effect";
import {
  entryCollections,
  imagePath,
  markdownPath,
} from "#content/collections";
import type { CompiledEntry } from "#content/compile";
import {
  listingMarkdown,
  llmsFull,
  llmsIndex,
} from "#content/markdown";
import {
  listedEntries,
  sitePages,
  standalonePages,
} from "#content/pages";
import { manifest, robots, sitemap } from "#seo/files";
import { ico, iconImage, loadImageAssets, socialImage } from "#build/images";
import type { ImageError } from "#build/images";
import type { PlatformError } from "effect/PlatformError";

export type Artifact = Effect.Effect<
  string | Uint8Array,
  ImageError | PlatformError,
  FileSystem.FileSystem
>;

const faviconSize = 48;

export const artifacts = (
  documents: readonly CompiledEntry[]
): ReadonlyMap<string, Artifact> => {
  const entries = listedEntries(documents);
  const pages = sitePages(documents);
  const index = llmsIndex(entries, standalonePages(documents));
  const files = new Map<string, Artifact>();
  const publish = (path: string, content: string) =>
    files.set(path, Effect.succeed(content));

  for (const page of pages) {
    publish(markdownPath(page.path), page.markdown);
    files.set(
      imagePath(page.path),
      loadImageAssets.pipe(
        Effect.flatMap((assets) => socialImage(page, assets))
      )
    );
  }

  publish("/llms.txt", index);
  publish("/llm.txt", index);
  publish("/llms-full.txt", llmsFull(documents));
  for (const collection of entryCollections) {
    publish(`/${collection}/llms.txt`, listingMarkdown(collection, entries));
  }

  publish("/sitemap.xml", sitemap(pages));
  publish("/robots.txt", robots());
  publish("/site.webmanifest", manifest());

  const icon = (size: number) =>
    loadImageAssets.pipe(
      Effect.flatMap((assets) => iconImage(size, assets))
    );
  files.set(
    "/favicon.ico",
    icon(faviconSize).pipe(Effect.map((png) => ico(png, faviconSize)))
  );
  files.set("/apple-touch-icon.png", icon(180));
  files.set("/icon-192.png", icon(192));
  files.set("/icon-512.png", icon(512));

  return files;
};
