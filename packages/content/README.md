# Content

Every page of [Effect.directory](https://effect.directory) that is not a listing comes from a Markdown file here.

```text
entries/projects/<slug>.md    → /projects/<slug>
entries/tools/<slug>.md       → /tools/<slug>
entries/tutorials/<slug>.md   → /tutorials/<slug>
entries/community/<slug>.md   → /community/<slug>
entries/built-with-effect/<slug>.md → /built-with-effect/<slug>
entries/pages/<slug>.md       → /<slug>
```

The front matter contract is [`src/schema.ts`](./src/schema.ts). See [the contribution guide](./entries/pages/contribute.md) for an example.

## Markdown

- Headings start at `##`. The title in the front matter is the page's `#` heading.
- Raw HTML is not rendered.
- Link to other pages with root-relative paths such as `/projects/effect`.
- Callouts use `> [!NOTE]`, `> [!TIP]` or `> [!WARNING]`.
- In a tutorial hosted here (one without `url`), every `ts` code block is type checked as its own module, so include its imports.
