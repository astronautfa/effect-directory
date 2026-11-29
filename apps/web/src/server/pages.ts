/**
 * Everything that is not the JSON API: prerendered files from static assets,
 * Markdown negotiation, and server rendering for what was not prerendered.
 */
import { Effect } from "effect";
import {
  HttpEffect,
  HttpRouter,
  HttpServerRequest,
  HttpServerResponse,
} from "effect/http";

import { entryCollections, markdownPath } from "../content/collections.ts";
import { isFiltered, parseListingSearch } from "../content/listing.ts";
import { notFoundMarkdown } from "../content/markdown.ts";
import { fileContentType, prefersMarkdown } from "./negotiation.ts";

export interface SiteHost {
  /** The prerendered files; a missing one answers 404. */
  readonly assets: (request: Request) => Promise<Response>;
  /** TanStack Start's server renderer. */
  readonly render: (request: Request) => Promise<Response>;
}

const notFound = 404;
const markdownType = "text/markdown; charset=utf-8";

// A rough, widely used estimate.
const bytesPerToken = 4;

const wantsFilteredListing = (url: URL) =>
  entryCollections.some((collection) => url.pathname === `/${collection}`) &&
  isFiltered(parseListingSearch(Object.fromEntries(url.searchParams)));

const passThrough = (response: Response) =>
  HttpServerResponse.raw(response, {
    status: response.status,
    headers: response.headers,
  });

const makePage = (host: SiteHost) => {
  const assets = Effect.fn("assets")(function* assets(request: Request) {
    return yield* Effect.promise(async () => await host.assets(request));
  });

  const render = HttpEffect.fromWebHandler(host.render);

  const markdown = Effect.fn("markdown")(function* markdown(
    request: Request,
    path: string
  ) {
    const url = new URL(path, request.url);
    const file = yield* assets(new Request(url, { headers: request.headers }));

    if (file.status === notFound) {
      return HttpServerResponse.text(notFoundMarkdown, {
        contentType: markdownType,
        status: notFound,
      });
    }

    const body = new Uint8Array(
      yield* Effect.promise(async () => await file.arrayBuffer())
    );

    const headers = new Headers(file.headers);
    headers.set(
      "x-markdown-tokens",
      String(Math.ceil(body.byteLength / bytesPerToken))
    );

    return HttpServerResponse.uint8Array(body, {
      headers,
      contentType: markdownType,
      status: file.status,
    });
  });

  return Effect.gen(function* page() {
    const server = yield* HttpServerRequest.HttpServerRequest;
    const request = yield* HttpServerRequest.toWeb(server);
    const url = new URL(request.url);

    if (fileContentType(url.pathname) !== undefined) {
      if (url.pathname.endsWith(".md")) {
        return yield* markdown(request, url.pathname);
      }

      return passThrough(yield* assets(request));
    }

    if (prefersMarkdown(request.headers.get("accept") ?? "")) {
      const path = url.pathname.replace(/(?<=.)\/$/u, "");

      return yield* markdown(request, markdownPath(path));
    }

    // Static assets ignore the query string, so a filtered listing is rendered.
    if (wantsFilteredListing(url)) {
      return yield* render;
    }

    const file = yield* assets(request);

    return file.status === notFound ? yield* render : passThrough(file);
  });
};

// Listed instead of `*`, which would take `HEAD` before the router retries it
// as `GET`.
const otherMethods = ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"] as const;

export const pageLayer = (host: SiteHost) =>
  HttpRouter.addAll([
    HttpRouter.route("GET", "*", makePage(host)),
    ...otherMethods.map((method) =>
      HttpRouter.route(method, "*", HttpEffect.fromWebHandler(host.render))
    ),
  ]);
