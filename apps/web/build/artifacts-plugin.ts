/**
 * Publishes the Markdown, `llms.txt`, sitemap and image files: into the client
 * output when building, and on request in development.
 */
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import type { Connect, Plugin } from "vite-plus";
import type { ServerResponse } from "node:http";
import { markdownPath } from "../src/content/collections.ts";
import {
  fileContentType,
  prefersMarkdown,
} from "../src/server/negotiation.ts";
import { artifacts } from "./artifacts.ts";
import { loadContent } from "./load-content.ts";

const allFiles = Effect.gen(function* allFiles() {
  const files = artifacts(yield* loadContent());
  return yield* Effect.forEach(
    files,
    ([path, contents]) =>
      contents.pipe(Effect.map((source) => ({ path, source }))),
    { concurrency: 8 }
  );
});

const oneFile = Effect.fn("oneFile")(function* oneFile(path: string) {
  const contents = artifacts(yield* loadContent()).get(path);
  return contents === undefined ? undefined : yield* contents;
});

/** The published file a development request asks for, if it asks for one. */
const requestedFile = (request: Connect.IncomingMessage) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  if (prefersMarkdown(request.headers.accept ?? "")) {
    return fileContentType(pathname) === undefined
      ? markdownPath(pathname)
      : pathname;
  }
  return fileContentType(pathname) === undefined ? undefined : pathname;
};

const serve = async (
  request: Connect.IncomingMessage,
  response: ServerResponse,
  next: Connect.NextFunction
) => {
  const path = requestedFile(request);
  if (path === undefined || path.startsWith("/@")) {
    next();
    return;
  }
  try {
    const body = await Effect.runPromise(
      oneFile(path).pipe(Effect.provide(NodeServices.layer))
    );
    if (body === undefined) {
      next();
      return;
    }
    response.setHeader("content-type", fileContentType(path) ?? "text/plain");
    response.end(body);
  } catch (error) {
    next(error);
  }
};

export const artifactsPlugin = (): Plugin => ({
  // Its development middleware has to answer before the Worker does.
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      void serve(request, response, next);
    });
  },
  enforce: "pre",
  async generateBundle() {
    if (this.environment.name !== "client") {
      return;
    }
    const files = await Effect.runPromise(
      allFiles.pipe(Effect.provide(NodeServices.layer))
    );
    for (const { path, source } of files) {
      this.emitFile({ fileName: path.slice(1), source, type: "asset" });
    }
  },
  name: "effect-directory:artifacts",
});
