/** The Worker: Effect routes requests, TanStack Start renders pages. */
import startHandler, {
  createServerEntry,
} from "@tanstack/react-start/server-entry";
import { env } from "cloudflare:workers";

import { entries } from "./content/catalog.ts";
import { makeSite } from "./server/app.ts";

const missing = new Response(null, { status: 404 });

const worker = makeSite({
  entries,
  host: {
    // In development nothing is prerendered: every page is rendered on request.
    assets: async (request) =>
      import.meta.env.DEV ? missing.clone() : await env.ASSETS.fetch(request),
    render: async (request) => await startHandler.fetch(request),
  },
});

export default createServerEntry({
  fetch: async (request) => await worker.fetch(request),
});
