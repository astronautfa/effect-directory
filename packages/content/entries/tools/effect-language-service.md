---
title: "Effect Language Service"
description: "The TypeScript language service plugin with Effect refactors and diagnostics, for projects on TypeScript versions before 7."
kind: "editor"
url: "https://github.com/Effect-TS/language-service"
repository: "https://github.com/Effect-TS/language-service"
maintainer: "Effect-TS"
license: "MIT"
install: "npm install --save-dev @effect/language-service"
addedAt: "2026-11-29"
tags: [typescript, language-service, diagnostics]
---

A TypeScript language service plugin that adds Effect refactors and diagnostics to editors that speak TypeScript's language service protocol.

## Which one do you need?

Projects on **TypeScript 7 or newer** should use [Effect tsgo](/tools/effect-tsgo) instead. The repository says so itself. This plugin remains the choice for earlier TypeScript versions.

## Set up

After installing the package, add the plugin to your `tsconfig.json`:

```jsonc
{
  "compilerOptions": {
    "plugins": [{ "name": "@effect/language-service" }],
  },
}
```
