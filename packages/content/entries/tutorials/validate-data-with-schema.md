---
title: "Validate data with Effect Schema"
description: "Describe data once, decode unknown input into a typed value, and report precise errors when the input is wrong."
level: "beginner"
format: "guide"
author: "Effect.directory contributors"
effectVersion: "v4"
addedAt: "2026-11-29"
tags: [schema, validation]
---

`Schema` turns one definition into both a TypeScript type and a runtime decoder. This directory uses it to check the front matter of every entry.

## Describe the data

```ts title="entry.ts"
import { Schema } from "effect";

export const Entry = Schema.Struct({
  title: Schema.String.check(Schema.isNonEmpty(), Schema.isMaxLength(70)),
  level: Schema.Literals(["beginner", "intermediate", "advanced"]),
  featured: Schema.optionalKey(Schema.Boolean),
});

export type Entry = typeof Entry.Type;
```

## Decode unknown input

Data from a file, a request or a database is `unknown` until you decode it.

```ts title="decode.ts"
import { Effect, Schema } from "effect";

const Entry = Schema.Struct({ title: Schema.String });

export const readEntry = (json: string) =>
  Schema.decodeUnknownEffect(Schema.fromJsonString(Entry))(json);

export const title = readEntry('{"title":"Effect"}').pipe(
  Effect.map((entry) => entry.title)
);
```

## Reject unknown keys

By default, extra keys are dropped. When a typo should be an error, say so.

```ts title="strict.ts"
import { Schema } from "effect";

const Entry = Schema.Struct({ title: Schema.String });

export const decodeStrict = Schema.decodeUnknownSync(Entry, {
  onExcessProperty: "error",
});
```
