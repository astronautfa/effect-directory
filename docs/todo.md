# effect.directory: todo

Tracks [requirements.md](./requirements.md). Tick an item only after verifying it.

## 1. Foundation

- [ ] Root workspace: `package.json` (catalog), `vite.config.ts`, `tsconfig`, `.gitignore`, `.node-version`, `LICENSE`
- [ ] Ultracite lint and format presets, Effect rules, Vite+ plugin
- [ ] `vp install`, `git init`, `vp config` hooks, staged checks
- [ ] Prove `effect-tsgo vp check` and tsrs run

## 2. UI

- [ ] `@erbium-ui/icons` from npm, own SVGs in `packages/ui/src/icons`
- [ ] `packages/ui` with Erbium registry, components, styles
- [ ] Self-hosted fonts, dark theme

## 3. Content

- [ ] Effect Schema contract
- [ ] Projects, tools, tutorials, community and standalone pages
- [ ] Verify every external URL and type check tutorial code

## 4. App

- [ ] TanStack Start + Cloudflare local runtime
- [ ] Content compiler Vite plugin, catalog, TOC
- [ ] Markdown renderer with highlighting and copy
- [ ] Shell, home, listing and entry pages, 404
- [ ] Search, filters, sort, command palette
- [ ] Markdown twins, llms files, catalog JSON, sitemap, robots, manifest
- [ ] SEO metadata, JSON-LD, icons
- [ ] OG image generation
- [ ] Effect Worker entry: negotiation, headers, filtered SSR
- [ ] Prerender every page

## 5. Infra and project

- [x] `packages/infra` Alchemy stack
- [ ] README, CONTRIBUTING, PR template, CODEOWNERS, CI workflow
- [ ] Ruler instructions and skills

## 6. Verification

- [ ] `vp check` passes
- [ ] `vp test` passes
- [ ] Clean `vp run build` passes, build verification passes
- [ ] Preview server: pages, `.md`, negotiation, 404, filtered SSR
- [ ] Browser pass: desktop and mobile, search, filters, no console or hydration errors

## 7. Deploy

- [ ] Confirm Cloudflare profile and GitHub repository
- [ ] Deploy and smoke test
