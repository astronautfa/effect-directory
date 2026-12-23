# effect.directory

A community directory for [Effect](https://effect.website): projects, tools, tutorials and places to talk. Every entry is a Markdown file in this repository, added through a pull request.

This is a community project. It is not affiliated with Effectful Technologies.

## What is in the directory

| Collection | Contents |
| --- | --- |
| `projects` | Libraries, frameworks, infrastructure and applications |
| `tools` | Agent skills, MCP servers, CLIs, editor support and linters |
| `tutorials` | Guides, courses, videos, documentation and interactive lessons |
| `community` | Chat, social accounts, videos, podcasts and events |
| `built-with-effect` | Products that use Effect in their core systems |

## Getting started

You need [Node.js](https://nodejs.org) 24.15 or later (the version in `.node-version` is recommended) and [Bun](https://bun.sh) 1.4.5.

```sh
git clone https://github.com/astronautfa/effect-directory.git
cd effect-directory
bun install
bun run dev
```

The site runs at <http://localhost:3000>. No Cloudflare account or environment variables are needed for local development.

## Scripts

Run these from the repository root.

| Command             | What it does                                  |
| ------------------- | --------------------------------------------- |
| `bun run dev`       | Start the development server                  |
| `bun run build`     | Build the site and prerender its pages        |
| `bun run preview`   | Serve the production build locally            |
| `bun run check`     | Check formatting, lint rules and types        |
| `bun run fix`       | Apply the automatic formatting and lint fixes |
| `bun run typecheck` | Check types only                              |
| `bun run test`      | Run the tests                                 |
| `bun run ready`     | Run `check`, `test` and `build`               |
| `bun run taze`      | Preview workspace dependency updates          |
| `bun run update`    | Choose and apply dependency updates           |

A pre-commit hook runs `vp check --fix` on staged files.

## Project structure

```text
apps/web            The site: content compiler, pages, JSON API, social images
packages/content    Markdown entries and the schema that validates them
packages/ui         Erbium UI components, styles, fonts and our own icons
packages/infra      Alchemy stack that deploys to Cloudflare
docs                Requirements and todo list
```

The stack is [TanStack Start](https://tanstack.com/start) and React, [Effect](https://effect.website) for server and build code, [Tailwind CSS](https://tailwindcss.com) with [Erbium UI](https://ui.erbium.app), [Vite+](https://viteplus.dev) as the toolchain, and [Alchemy](https://alchemy.run) on Cloudflare Workers.

`packages/ui/src` is third-party source and is excluded from lint and format. Do not edit it by hand; run `vp exec erbium update` to update it.

Icons come from [`@erbium-ui/icons`](https://www.npmjs.com/package/@erbium-ui/icons). To add one, copy its SVG into [`packages/ui/src/icons/ui`](packages/ui/src/icons/ui/README.md) if it follows the text color, or [`packages/ui/src/icons/brands`](packages/ui/src/icons/brands/README.md) if it keeps its own colors.

Web app code uses extensionless imports such as `#components/site-header` and `#content/catalog`. The app's `package.json` defines its internal aliases. Across workspaces, import by package name and exported subpath, for example `@effect-directory/content` or `@effect-directory/ui/components/button`. Keep file extensions for assets such as stylesheets.

## Contributing

### Add or correct an entry

1. Fork the repository.
2. Create or edit `packages/content/entries/<collection>/<slug>.md`. The file name becomes the page address.
3. Fill in the front matter and write a short summary in your own words.
4. Open a pull request.

For example, `packages/content/entries/projects/my-library.md`:

```yaml
---
title: My Library
description: One sentence that says what the library does and who it is for.
category: library
url: https://example.com
repository: https://github.com/example/my-library
maintainer: example
license: MIT
createdAt: "2026-01-15"
addedAt: "2026-11-29"
tags: [http, schema]
---
```

Invalid front matter fails the build with the file name and the field that is wrong.

The [contribution guide](packages/content/entries/pages/contribute.md) lists the fields for each collection and what gets accepted. The full contract is in [`schema.ts`](packages/content/src/schema.ts), and the Markdown rules are in the [content README](packages/content/README.md).

### Change the site

Edit the code in `apps/web`, then run `bun run check` and `bun run build` before opening a pull request.

## For agents and scripts

| Address | Returns |
| --- | --- |
| `/<page>.md` | The Markdown version of a page |
| `/llms.txt` | An index of the directory |
| `/llms-full.txt` | The full text of the directory |
| `/<collection>/llms.txt` | One collection |
| `/api/entries` | JSON, filtered by `collection`, `q` and `tag` |
| `/api/entries/<collection>/<slug>` | One entry as JSON |
| `/api/openapi.json` | The OpenAPI description |

A request for a page with `Accept: text/markdown` also returns Markdown.

## Deployment

Maintainers deploy with Alchemy. This needs a Cloudflare profile, set up once with `bun run --cwd packages/infra profile`.

| Command                  | Target                                |
| ------------------------ | ------------------------------------- |
| `bun run plan`           | Show the changes to production        |
| `bun run deploy`         | Deploy to `effect.directory`          |
| `bun run deploy:preview` | Deploy to a `workers.dev` preview URL |

## Credits

- The animated hero background is adapted from [Holocron](https://holocron.so) (MIT, © Tommy Morelli).
- The shaking skull follows [Effect Institute](https://effect.institute) (MIT, © Kit Langton) and uses a [Phosphor](apps/web/LICENSE.phosphor.md) icon.
- The Effect logo belongs to its owners. See the [Effect brand guidelines](https://effect.website/brand-assets).
- Icon licences ship with [`@erbium-ui/icons`](https://www.npmjs.com/package/@erbium-ui/icons).

## License

[MIT](LICENSE)
