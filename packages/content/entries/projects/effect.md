---
title: "Effect"
description: "The TypeScript library for typed errors, dependency injection, structured concurrency, scheduling, tracing and schema validation."
category: "core"
url: "https://effect.website"
repository: "https://github.com/Effect-TS/effect"
maintainer: "Effect-TS"
license: "MIT"
createdAt: "2019-11-13"
addedAt: "2026-11-29"
tags: [typescript, runtime, schema, concurrency]
featured: true
---

Effect is a library for building robust, type-safe applications in TypeScript. It treats the hard parts of production software as values you can compose: expected errors, dependencies, concurrency, retries, tracing and data validation.

## What you get

- **Typed errors.** The type of a program says how it can fail, and the compiler checks that you handle it.
- **Dependency injection.** Services appear in the type signature and are supplied with layers.
- **Structured concurrency.** Fibers are supervised, and interruption releases resources.
- **Schema.** One definition decodes, validates and encodes your data.

## Install

```sh
bun add effect
```

Effect 4 is a long-term support release. TypeScript 5.9 or newer with `strict` enabled is required, and TypeScript 7 is recommended. If you are coming from Effect 3, follow the [migration guide](https://github.com/Effect-TS/effect/blob/main/MIGRATION.md).

## Start learning

Read [Your first Effect program](/tutorials/your-first-effect), then the [official documentation](https://effect.website/docs).
