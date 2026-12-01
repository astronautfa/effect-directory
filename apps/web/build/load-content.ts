/** Reads and compiles `packages/content` outside the bundler. */
import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem, Path } from "effect";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { compileEntry } from "#content/compile";
import { entryPath } from "#content/collections";

// Vite rewrites import.meta.resolve in bundled configs through a Node loader hook.
const require = createRequire(import.meta.url);

export const entriesDirectory = join(
  dirname(require.resolve("@effect-directory/content/package.json")),
  "entries"
);

export const loadContent = Effect.fn("loadContent")(function* loadContent(
  directory: string = entriesDirectory
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const names = yield* fs.readDirectory(directory, { recursive: true });
  const files = names
    .filter((name) => name.endsWith(".md"))
    .toSorted()
    .map((name) => path.join(directory, name));

  // Every file is checked, so one run reports every invalid entry.
  const documents = yield* Effect.validate(
    files,
    (file) =>
      fs
        .readFileString(file)
        .pipe(Effect.flatMap((source) => compileEntry(file, source))),
    { concurrency: 16 }
  );

  return documents.toSorted((left, right) =>
    entryPath(left.entry).localeCompare(entryPath(right.entry), "en")
  );
});

export const readContent = async (directory?: string) =>
  await Effect.runPromise(
    loadContent(directory).pipe(Effect.provide(NodeServices.layer))
  );
