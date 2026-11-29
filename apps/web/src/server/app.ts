import { Layer } from "effect";
import { HttpRouter, HttpServer } from "effect/http";

import type { Entry } from "../content/entry-schema.ts";
import { apiLayer } from "./api-live.ts";
import { withSiteHeaders } from "./headers.ts";
import { pageLayer } from "./pages.ts";
import type { SiteHost } from "./pages.ts";

export const makeSite = (options: {
  readonly entries: readonly Entry[];
  readonly host: SiteHost;
}) => {
  const routes = Layer.mergeAll(
    apiLayer(options.entries),
    pageLayer(options.host)
  ).pipe(Layer.provide(HttpServer.layerServices));

  const web = HttpRouter.toWebHandler(routes, { disableLogger: true });

  return {
    dispose: web.dispose,
    fetch: async (request: Request) =>
      withSiteHeaders(request, await web.handler(request)),
  };
};
