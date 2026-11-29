---
title: "Effect tsgo"
description: "Effect diagnostics, quick fixes and lint rules for TSRS, TypeScript-Go and Oxlint, shipped as the @effect/tsgo package."
kind: "editor"
url: "https://github.com/Effect-TS/tsgo"
repository: "https://github.com/Effect-TS/tsgo"
maintainer: "Effect-TS"
license: "MIT"
install: "npx @effect/tsgo setup"
addedAt: "2026-11-29"
tags: [typescript, language-service, oxlint, diagnostics]
featured: true
---

`@effect/tsgo` builds the Effect Language Service for the native TypeScript compilers: [TSRS](https://github.com/oxc-project/tsrs) and [TypeScript-Go](https://github.com/microsoft/TypeScript-Go). It adds Effect-specific diagnostics and hover information, and exposes the same checks as Oxlint rules.

## Run without patching

The `effect-tsgo` binary can run its patched tools directly, which leaves `node_modules` untouched.

```sh
effect-tsgo tsrs --noEmit
effect-tsgo oxlint --type-aware
effect-tsgo vp check
```

This site is checked exactly this way. Each release supports specific compiler and Oxlint versions, listed in the repository.
