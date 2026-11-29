import { IconSpriteProvider } from "@effect-directory/ui/components/icon";
import spriteUrl from "@erbium/icons/sprite.svg?url";
import fontUrl from "@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2?url";
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SiteShell } from "../components/site-shell.tsx";
import { SkipLink } from "../components/skip-link.tsx";
import { pageTitle } from "../seo/head.ts";
import { site } from "../site.ts";

import stylesheet from "../styles.css?url";

const Document = ({ children }: { readonly children: ReactNode }) => (
  <html className="dark" lang="en">
    <head>
      <HeadContent />
    </head>
    <body>
      <IconSpriteProvider href={spriteUrl}>
        <SkipLink />
        <SiteShell>{children}</SiteShell>
      </IconSpriteProvider>
      <Scripts />
    </body>
  </html>
);

export const Route = createRootRoute({
  head: ({ matches }) => {
    // A loader that finds nothing sets its match's status. A path that matches
    // no route is flagged instead.
    const missing = matches.some(
      // oxlint-disable-next-line eslint/no-underscore-dangle -- the router's own name for the flag
      (match) => match.status === "notFound" || match._notFound === true
    );

    return {
      links: [
        { href: stylesheet, rel: "stylesheet" },
        {
          as: "font",
          crossOrigin: "anonymous",
          href: fontUrl,
          rel: "preload",
          type: "font/woff2",
        },
        { href: "/favicon.ico", rel: "icon", sizes: "48x48" },
        { href: "/favicon.svg", rel: "icon", type: "image/svg+xml" },
        { href: "/apple-touch-icon.png", rel: "apple-touch-icon" },
        { href: "/site.webmanifest", rel: "manifest" },
      ],
      meta: [
        { charSet: "utf-8" },
        { content: "width=device-width, initial-scale=1", name: "viewport" },
        { content: site.themeColor, name: "theme-color" },
        { content: "dark", name: "color-scheme" },
        ...(missing
          ? [
              { title: pageTitle("Page not found") },
              { content: "noindex", name: "robots" },
            ]
          : []),
      ],
    };
  },
  shellComponent: Document,
});
