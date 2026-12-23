import { local as assetsBinding } from "@alchemy.run/cloudflare-runtime/core/bindings/assets/Assets";
import cloudflare from "@alchemy.run/cloudflare-runtime/vite";
import { assets, compatibilityDate } from "@effect-directory/web/worker-config";
import { icons } from "@erbium-ui/icons/vite";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";
import { artifactsPlugin } from "#build/artifacts-plugin";
import { contentPlugin } from "#build/content-plugin";
import { entriesDirectory, readContent } from "#build/load-content";
import { sitePages } from "#content/pages";

export default defineConfig(async ({ command, isPreview }) => {
  const documents = await readContent();
  const development = command === "serve" && isPreview !== true;

  return {
    build: { cssMinify: "esbuild" },
    environments: {
      // Alchemy keeps Worker source maps. Vite's CSS plugin strips style
      // imports from server chunks without a map, which Rolldown flags.
      ssr: {
        build: { rolldownOptions: { checks: { sourcemapBroken: false } } },
      },
    },
    plugins: [
      contentPlugin(),
      // Before the Cloudflare plugin, so its dev middleware runs first.
      artifactsPlugin(),
      // Alchemy injects its own Cloudflare plugin into deploy builds. Start's
      // prerender preview reopens this file without it, so preview keeps ours.
      process.env.ALCHEMY_CLOUDFLARE_VITE_INJECTED === "1" && isPreview !== true
        ? undefined
        : cloudflare({
            compatibilityDate,
            // Deploys add the `ASSETS` binding themselves.
            worker: {
              // Running the Worker first would also hand it Vite's modules,
              // styles and public files, so development keeps assets first.
              assets: development ? undefined : assets,
              bindings: [assetsBinding("ASSETS")],
              name: "effect-directory",
            },
          }),
      icons(),
      tailwindcss(),
      tanstackStart({
        pages: sitePages(documents).map((page) => ({ path: page.path })),
        prerender: {
          autoStaticPathsDiscovery: false,
          crawlLinks: false,
          enabled: true,
          failOnError: true,
        },
        sitemap: { enabled: false },
      }),
      react(),
    ],
    preview: { port: 3000 },
    resolve: { alias: { "#content-entries": entriesDirectory } },
    server: { port: 3000 },
  };
});
