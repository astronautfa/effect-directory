---
title: "Your first Effect program"
description: "Create, compose and run an Effect 4 program, and see why the type of a program tells you what can go wrong."
level: "beginner"
format: "guide"
author: "Effect.directory contributors"
effectVersion: "v4"
addedAt: "2026-11-29"
tags: [introduction, generators, running]
featured: true
---

An `Effect<Success, Error, Requirements>` is a description of work. Nothing happens until you run it. That one idea is behind most of the library.

## Install

```sh
bun add effect
```

## Describe some work

`Effect.succeed` wraps a value you already have. `Effect.sync` delays a computation until the program runs.

```ts title="describe.ts"
import { Effect } from "effect";

const answer = Effect.succeed(42);

const now = Effect.sync(() => new Date().toISOString());

export const program = Effect.all([answer, now]);
```

## Compose with generators

Inside `Effect.gen`, `yield*` runs an effect and gives you its value. It reads like `async` and `await`, but the type keeps track of errors and dependencies.

```ts title="greet.ts"
import { Effect } from "effect";

const readName = Effect.succeed("Ada");

export const greet = Effect.gen(function* () {
  const name = yield* readName;
  yield* Effect.log(`Hello, ${name}`);
  return name.length;
});
```

## Wrap code that can throw

Use `Effect.tryPromise` at the edge of your program, and give the failure a name.

```ts title="fetch.ts"
import { Data, Effect } from "effect";

class RequestFailed extends Data.TaggedError("RequestFailed")<{
  readonly cause: unknown;
}> {}

export const download = (url: string) =>
  Effect.tryPromise({
    try: async () => {
      const response = await fetch(url);
      return await response.text();
    },
    catch: (cause) => new RequestFailed({ cause }),
  });
```

The type of `download` is `Effect<string, RequestFailed>`. A caller cannot forget that it may fail.

## Run it

Run effects at the outermost edge of your application.

```ts title="main.ts"
import { Effect } from "effect";

const program = Effect.log("Hello from Effect");

await Effect.runPromise(program);
```

> [!TIP]
> Add [Effect tsgo](/tools/effect-tsgo) to your editor. It warns you when an effect is created and never run.

## Next

[Model failures with typed errors](/tutorials/typed-errors).
