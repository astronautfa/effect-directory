---
title: "Effect Prisma Generator"
description: "A Prisma generator that creates a typed Effect service around your Prisma Client, with errors and transaction support."
kind: "cli"
url: "https://github.com/m9tdev/effect-prisma-generator"
repository: "https://github.com/m9tdev/effect-prisma-generator"
maintainer: "m9tdev"
license: "MIT"
install: "npm install --save-dev effect-prisma-generator"
addedAt: "2026-11-29"
tags: [database, prisma, code-generation]
---

This generator turns your Prisma schema into an Effect service.

## Features

- Every Prisma operation is wrapped in `Effect`.
- Generated types match your schema.
- Works with `Layer` and `Context`.
- Prisma errors become typed Effect errors.
