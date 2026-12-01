import { Layer } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import type { Entry } from "#content/entry-schema";
import { apiLayer } from "#server/api-live";
import { withSiteHeaders } from "#server/headers";
import { pageLayer } from "#server/pages";
import type { SiteHost } from "#server/pages";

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
