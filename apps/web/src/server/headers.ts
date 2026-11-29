/** Headers every response leaves with. */
import { absoluteUrl, site } from "../site.ts";
import { fileContentType } from "./negotiation.ts";

const security = {
  "content-security-policy":
    "base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
  "permissions-policy": "camera=(), geolocation=(), microphone=()",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-content-type-options": "nosniff",
} as const;

const year = 31_536_000;

export const withSiteHeaders = (request: Request, response: Response) => {
  const url = new URL(request.url);
  const headers = new Headers(response.headers);

  for (const [name, value] of Object.entries(security)) {
    headers.set(name, value);
  }

  const markdownFile = url.pathname.endsWith(".md");
  const api = url.pathname.startsWith("/api/");

  if (url.hostname === site.host) {
    headers.set("strict-transport-security", `max-age=${year}`);
  }

  // Previews and local builds stay out of search results, and so do the copies
  // of pages that exist for machines.
  if (url.hostname !== site.host || markdownFile || api) {
    headers.set("x-robots-tag", "noindex");
  }

  if (markdownFile) {
    const page = url.pathname.slice(0, -".md".length);
    headers.set(
      "link",
      `<${absoluteUrl(page === "/index" ? "/" : page)}>; rel="canonical"`
    );
  }

  if (api) {
    headers.set("access-control-allow-origin", "*");
  } else if (fileContentType(url.pathname) === undefined) {
    // The same URL answers with HTML or Markdown.
    headers.append("vary", "Accept");
  }

  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
};
