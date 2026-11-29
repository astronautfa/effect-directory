---
title: "Enfect"
description: "Oxlint rules for idiomatic Effect code, plus plugins that give Claude Code, Codex, OpenCode and Pi Effect guidance."
kind: "linter"
url: "https://github.com/mpsuesser/enfect"
repository: "https://github.com/mpsuesser/enfect"
maintainer: "mpsuesser"
license: "MIT"
install: "bun add -D oxlint @enfect/oxlint"
addedAt: "2026-11-29"
tags: [oxlint, agents, claude-code, v4]
---

One repository with two kinds of tool, built from the same guidance and rules.

- `@enfect/oxlint`: lint rules that flag Effect code that is not idiomatic, in the editor and in CI.
- Plugins for coding agents that add Effect guidance and skills, and review what the agent writes.

## Enable the lint rules

```json
{
  "jsPlugins": ["@enfect/oxlint"]
}
```
