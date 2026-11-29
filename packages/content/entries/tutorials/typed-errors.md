---
title: "Model failures with typed errors"
description: "Define tagged errors, recover from specific failures, and let the TypeScript compiler show which cases are still unhandled."
level: "beginner"
format: "guide"
author: "Effect.directory contributors"
effectVersion: "v4"
addedAt: "2026-11-29"
tags: [errors, schema]
featured: true
---

Effect keeps expected failures in the error channel of a program's type. This tutorial defines two errors and handles them one at a time.

## Define errors

A tagged error is a class with a `_tag` field. `Schema.TaggedError` also describes the data it carries.

```ts title="errors.ts"
import { Effect, Schema } from "effect";

export class NotANumber extends Schema.TaggedError<NotANumber>()("NotANumber", {
  input: Schema.String,
}) {}

export class OutOfRange extends Schema.TaggedError<OutOfRange>()("OutOfRange", {
  port: Schema.Number,
}) {}

export const parsePort = Effect.fn("parsePort")(function* (input: string) {
  const port = Number(input);
  if (!Number.isInteger(port)) {
    return yield* new NotANumber({ input });
  }
  if (port < 1024 || port > 65_535) {
    return yield* new OutOfRange({ port });
  }
  return port;
});
```

`parsePort` has the type `(input: string) => Effect<number, NotANumber | OutOfRange>`.

## Recover from one error

`Effect.catchTag` handles the errors you name and removes them from the type.

```ts title="recover.ts"
import { Data, Effect } from "effect";

class Missing extends Data.TaggedError("Missing")<{ readonly key: string }> {}
class Denied extends Data.TaggedError("Denied")<{ readonly key: string }> {}

declare const read: (key: string) => Effect.Effect<string, Missing | Denied>;

// Effect<string, Denied>: only `Missing` was handled.
export const theme = read("theme").pipe(
  Effect.catchTag("Missing", () => Effect.succeed("dark"))
);
```

## Handle several at once

```ts title="several.ts"
import { Data, Effect } from "effect";

class Timeout extends Data.TaggedError("Timeout") {}
class Offline extends Data.TaggedError("Offline") {}

declare const ping: Effect.Effect<string, Timeout | Offline>;

export const status = ping.pipe(
  Effect.catchTags({
    Offline: () => Effect.succeed("offline"),
    Timeout: () => Effect.succeed("slow"),
  })
);
```

## Errors or defects?

Put a failure in the error channel when a caller can reasonably react to it. A broken invariant is a defect: let it fail loudly. The [official guide](/tutorials/two-types-of-errors) covers the difference in detail.
