---
title: "Dependency injection with services and layers"
description: "Declare a service, provide it with a layer, and swap in a test implementation without changing the code that uses it."
level: "intermediate"
format: "guide"
author: "Effect.directory contributors"
effectVersion: "v4"
addedAt: "2026-11-29"
tags: [services, layers, testing]
---

A service is an interface that your program asks for. A layer builds an implementation. The third type parameter of `Effect` records which services are still missing.

## Declare a service

```ts title="greeter.ts"
import { Context, Effect, Layer } from "effect";

export class Greeter extends Context.Service<
  Greeter,
  {
    readonly greet: (name: string) => Effect.Effect<string>;
  }
>()("app/Greeter") {
  static readonly layer = Layer.succeed(
    Greeter,
    Greeter.of({
      greet: (name) => Effect.succeed(`Hello, ${name}`),
    })
  );
}
```

## Use it

Yield the service class to get the implementation. The program now requires `Greeter`.

```ts title="program.ts"
import { Context, Effect, Layer } from "effect";

class Greeter extends Context.Service<
  Greeter,
  { readonly greet: (name: string) => Effect.Effect<string> }
>()("app/Greeter") {}

const program = Effect.gen(function* () {
  const greeter = yield* Greeter;
  return yield* greeter.greet("Ada");
});

const TestGreeter = Layer.succeed(
  Greeter,
  Greeter.of({ greet: (name) => Effect.succeed(`test:${name}`) })
);

export const result = program.pipe(Effect.provide(TestGreeter));
```

Once you provide the layer, the requirement disappears from the type and the program can run.

## Layers that depend on layers

Build a service from other services with `Layer.effect`, then connect them with `Layer.provide`.

```ts title="compose.ts"
import { Context, Effect, Layer } from "effect";

class Prefix extends Context.Service<Prefix, { readonly value: string }>()(
  "app/Prefix"
) {}

class Log extends Context.Service<
  Log,
  { readonly write: (message: string) => Effect.Effect<void> }
>()("app/Log") {
  static readonly layer = Layer.effect(
    Log,
    Effect.gen(function* () {
      const prefix = yield* Prefix;
      return Log.of({
        write: (message) => Effect.log(`${prefix.value} ${message}`),
      });
    })
  );
}

export const LogLive = Log.layer.pipe(
  Layer.provide(Layer.succeed(Prefix, Prefix.of({ value: "[app]" })))
);
```

## Why bother

Tests replace a layer instead of patching modules. The compiler tells you when a dependency is missing.
