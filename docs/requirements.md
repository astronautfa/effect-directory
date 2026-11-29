# Effect.directory: requirements (v1)

## 1. Product

A public, MIT-licensed directory of the Effect (effect-ts) ecosystem: **projects**, **tools** (agent skills, MCP servers, command line tools, editor support, linters), **tutorials** and **community links**. Every entry is a Markdown file in this repository. Contributors add or edit entries through GitHub pull requests; maintainers review and merge.

The site is a community project. It is not affiliated with Effectful Technologies and must not present itself as official. It uses the Effect logo as published and follows the [brand guidelines](https://effect.website/brand-assets).

### Out of scope for v1

Database, auth, payments, comments, i18n, forms, AI chat, analytics, RSS, user accounts, submission forms, light theme.

## 2. Verified toolchain

Versions checked against npm on 2026-11-29.

| Concern | Choice |
| --- | --- |
| Runtime and package manager | Node 26, Bun 1.4.5 (only where Vite+ has no equivalent) |
| Toolchain | Vite+ 1.8.0: dev, build, preview, check, lint, fmt, test, staged hooks, task runner |
| TypeScript | `typescript` 7.0.2; type checking with **tsrs** 7.1.0-beta.tsrs4 (bundled by Vite+) |
| Effect checks | `@effect/tsgo` 0.74.1, run as `effect-tsgo vp …` so Oxlint and tsrs carry the Effect rules |
| Lint and format | Oxlint 1.94 and Oxfmt 0.79 via Vite+, configured with Ultracite 8.3.1 |
| Server and build code | Effect 4.1.7 |
| App | TanStack Start 1.170, React 19.3 |
| Markdown | `@tanstack/markdown` 1.2.1, `@tanstack/highlight` 1.2.12 |
| UI | Erbium UI (Base UI 1.9, Tailwind CSS 4.3), installed from `https://ui.erbium.app/r/` |
| Infrastructure | Alchemy 2.0.0-beta.87 on Cloudflare Workers + static assets |
| Agent tooling | `skills` 1.9.1, `@intellectronica/ruler` 0.3.46 |

## 3. Repository

```text
apps/web            TanStack Start site: content compiler, pages, agent files, OG images
packages/content    Markdown entries and their Effect Schema contract
packages/ui         Erbium UI source (registry managed), styles, fonts
packages/icons      Vendored @erbium/icons (not published to npm; Erbium components need it)
packages/infra      Alchemy stack that deploys to Cloudflare
```

## 4. Content (`packages/content`)

- One Markdown file per entry: `entries/<collection>/<slug>.md`. The file name is the slug.
- YAML front matter is validated with Effect Schema. An invalid file fails the build with its path and the failing field.
- Collections: `projects`, `tools`, `tutorials`, `community`. Standalone pages live in `entries/pages`.
- Shared fields: `title` (≤ 70 characters), `description` (50–160 characters), `tags` (1–6, lowercase kebab case), `addedAt` (ISO date), `featured` (optional).
- Projects: `url`, `repository`, `category`, `maintainer`, `license` (optional), `createdAt`.
- Tools: `kind` (`skill`, `mcp-server`, `cli`, `editor`, `linter`, `web`), `url`, `maintainer`, `repository` (optional), `license` (optional), `install` (optional, one command). Developer tools belong here, not in projects.
- Tutorials: `level`, `format`, `author`, `effectVersion` (optional), `url` (only when hosted elsewhere).
- Community: `url`, `platform`, `official`.
- Seed content must be real: every external URL resolves and every fact comes from the source. Curated entries use original summaries and link to the source.
- Original tutorials must contain code that type checks against the installed Effect version.

## 5. Markdown pipeline (`apps/web`)

- Parse once at build time in a small Vite plugin. No runtime Markdown parsing of strings.
- Heading ids and the table of contents come from the parsed document tree.
- Render the tree with the TanStack Markdown React renderer, mapped onto Erbium typography, links and tables.
- Highlight code with TanStack Highlight (selected languages only), with a copy button.
- Raw HTML in Markdown stays disabled, because content comes from pull requests.
- Editing, adding or deleting a Markdown file updates the dev server.

## 6. Pages

| Route | Page |
| --- | --- |
| `/` | Home: hero, introduction, featured entries per collection |
| `/projects`, `/tools`, `/tutorials`, `/community` | Collection listing with search, filters, sort |
| `/<collection>/<slug>` | Entry: content, metadata, table of contents, outbound link, install command with a copy button (tools), Markdown link, edit on GitHub, related entries |
| `/contribute` | Standalone Markdown page |
| any other | 404 with status 404 |

- Search, filters and sort live in the URL, are validated, are server rendered, and are shareable.
- Filters: projects by category and tag; tools by type and tag; tutorials by level, format and tag; community by platform and official.
- A global search palette (⌘K / Ctrl K) covers every entry.

## 7. Agent readability

- `/<page>.md` for **every** HTML page, including home and listings.
- `/llms.txt` and `/llm.txt` (identical), `/llms-full.txt`, and `/<collection>/llms.txt`.
- JSON API: `/api/entries` (filter by `collection`, `q`, `tag`) and `/api/entries/<collection>/<slug>`, with page and Markdown URLs, described at `/api/openapi.json`.
- `Accept: text/markdown` on a page URL returns its Markdown.
- Each page advertises its Markdown with `<link rel="alternate" type="text/markdown">` and a visible link.
- Markdown files are served as `text/markdown; charset=utf-8` and marked `noindex`.

## 8. SEO

- Unique title and description on every page; canonical URL.
- Open Graph and Twitter metadata, and a generated 1200×630 PNG for every page, with width, height and alt text.
- JSON-LD: `WebSite`, `CollectionPage`, `SoftwareSourceCode`, `TechArticle`, `SoftwareApplication`, `BreadcrumbList` as appropriate.
- `sitemap.xml` with `lastmod`, `robots.txt`, web manifest, favicon (SVG, ICO), Apple touch icon, theme colour.
- All pages prerendered at build time. Filtered listing URLs are server rendered and canonicalise to the clean URL. 404 pages are `noindex`.
- Semantic HTML: one `h1`, ordered headings, landmarks, skip link.
- Preview deployments are `noindex`.

## 9. Design

- Erbium UI for every control and surface. Colours, type roles, sizing and surfaces come from Erbium's styles.
- Typefaces match effect.website: Inter (with optical sizing) and JetBrains Mono, from Fontsource.
- Brand: the official white Effect logos, unaltered, 24 px or taller, with clear space of half their height: the logomark in the header, the combination mark for the word “Effect” in the hero title. The favicon and app icons are effect.website's.
- Dark theme only.
- Fonts are self-hosted: the build ships them with the site.
- Shell, after Holocron's website: a header with a logo row and a collection tab row, vertical lines beside the content, and horizontal rules with a dot at each crossing (wide screens). Every line is carved like Erbium's separator.
- The shell carries only what is needed: the header has search and the repository link; the footer has the independence note, Contribute and `llms.txt`.
- The shell fills the viewport. Only the content area scrolls, without overscroll bounce.
- Small screens navigate through a drawer built from Erbium's sidebar, as in Erbium's app shell, listing the collections and Contribute.
- The home page opens with a full-width hero: the title “Directory of Effect to help you not die” over an animated field of characters. A red skull stands for its last word, shaking as it appears and on each click; screen readers hear “die”. Everything holds still when reduced motion is preferred.
- Otherwise an original design. Page content must not copy the Erbium docs site.
- Keyboard accessible, visible focus, reduced motion respected, usable from 320 px wide.

## 10. Server code

All server-side and build-time code is written with Effect: content compilation, agent files, sitemap, OG images, the Worker entry and infrastructure.

## 11. Quality

- `vp check` (format, Oxlint with Ultracite core, React, TanStack, Vitest, JS plugins, anti-slop, shadcn and Effect rules, type check) passes.
- `vp test` covers content validation, the Markdown pipeline, agent files, SEO metadata, search/filter logic and the Worker.
- A build verification step checks every prerendered page for its metadata, OG image, Markdown twin and internal links.
- Vendored third-party source (`packages/ui/src`, `packages/icons/src`) is excluded from lint and format.
- Git hooks run through `vp config` and `vp staged`.
- `vp run build` works on a clean machine without Cloudflare credentials.
- GitHub Actions runs check, test and build on pull requests.

## 12. Deployment

- `packages/infra` deploys the app with Alchemy: `prod` to `effect.directory`, `preview` to a `workers.dev` URL.
- Deploying needs a Cloudflare profile and is run by a maintainer.

## 13. Agent setup

- Ruler: `.ruler/` is the single source for agent instructions; `vp run ruler:apply` generates agent files.
- Skills installed at project scope with the `skills` CLI and recorded in `skills-lock.json`.

## 14. Legal

- `LICENSE`: MIT.
- Third-party licences kept for fonts (OFL) and icons.
