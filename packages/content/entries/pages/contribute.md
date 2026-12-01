---
title: "Contribute an entry"
description: "Add or correct a directory entry by editing a Markdown file and opening a pull request."
updatedAt: "2026-12-01"
---

Contributions happen on GitHub. You do not need to run anything locally to fix a typo: open any page, choose **Edit on GitHub**, and propose the change.

## Add an entry

1. Fork [the repository](https://github.com/astronautfa/effect-directory).
2. Create `packages/content/entries/<collection>/<slug>.md`, where the collection is `projects`, `tools`, `tutorials`, `community`, or `built-with-effect`.
3. Fill in the front matter and write a short summary in your own words.
4. Open a pull request. A maintainer reviews and merges it.

## Front matter

Every entry needs a title, a description of 50 to 160 characters, one to six tags and the date it was added.

```yaml title="packages/content/entries/projects/my-library.md"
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

The other collections use these extra fields.

| Collection | Required fields | Optional |
| --- | --- | --- |
| `tools` | `kind`, `url`, `maintainer` | `repository`, `license`, `install` |
| `tutorials` | `level`, `format`, `author` | `url`, `effectVersion` |
| `community` | `url`, `platform`, `official` |  |
| `built-with-effect` | `url`, `sector`, `source` | `repository`, `careersUrl` |

For Built with Effect entries, explain where the product uses Effect in a core system and link to a source that documents that use. Set `source` to `open-source` or `closed-source` for the product itself. Add `careersUrl` when the product team has public job openings.

## Add a skill or tool

Set `kind` to `skill`, `mcp-server`, `cli`, `editor`, `linter` or `web`. If one command installs or runs the tool, put it in `install`. The page shows it with a copy button.

```yaml title="packages/content/entries/tools/my-skill.md"
---
title: My Effect Skill
description: One sentence that says what the skill teaches an agent and who it is for.
kind: skill
url: https://github.com/example/my-skill
repository: https://github.com/example/my-skill
maintainer: example
license: MIT
install: npx skills add example/my-skill
addedAt: "2026-11-29"
tags: [agents, testing]
---
```

## What gets accepted

- It is about Effect or depends on it.
- Links work and facts can be checked at the source.
- The text is your own. Do not copy articles.
- No affiliate links or undisclosed promotion.

## Check locally

```sh
vp install
vp run ready
```

Invalid front matter fails with the file name and the field that is wrong.
