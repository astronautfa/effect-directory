/** The sitemap, robots rules and web app manifest. */
import type { SitePage } from "../content/pages.ts";
import { absoluteUrl, site } from "../site.ts";

const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

export const sitemap = (pages: readonly SitePage[]) => {
  const urls = pages
    .map(
      (page) =>
        `  <url>\n    <loc>${escapeXml(absoluteUrl(page.path))}</loc>\n    <lastmod>${page.lastModified}</lastmod>\n  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
};

export const robots = () =>
  `User-agent: *\nAllow: /\n\nSitemap: ${absoluteUrl("/sitemap.xml")}\n`;

export const manifest = () =>
  `${JSON.stringify(
    {
      background_color: site.themeColor,
      description: site.description,
      display: "standalone",
      icons: [192, 512].map((size) => ({
        sizes: `${size}x${size}`,
        src: `/icon-${size}.png`,
        type: "image/png",
      })),
      name: site.name,
      short_name: "Effect dir",
      start_url: "/",
      theme_color: site.themeColor,
    },
    null,
    2
  )}\n`;
