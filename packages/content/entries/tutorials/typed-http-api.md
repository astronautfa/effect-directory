---
title: "Build a typed HTTP API"
description: "Define endpoints with HttpApi, implement them, and serve them as a standard web request handler on any runtime."
level: "intermediate"
format: "guide"
author: "Effect.directory contributors"
effectVersion: "v4"
addedAt: "2026-11-29"
tags: [http, openapi, server]
---

`HttpApi` separates the description of an API from its implementation. The same description produces the server routes, an OpenAPI document and a typed client. This site's [JSON API](/api/openapi.json) is built this way.

## Describe the API

```ts title="api.ts"
import { Schema } from "effect";
import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "effect/http-api";

export const Greeting = Schema.Struct({ message: Schema.String });

export const Api = HttpApi.make("app").add(
  HttpApiGroup.make("greetings").add(
    HttpApiEndpoint.get("hello", "/hello/:name", {
      params: { name: Schema.String },
      success: Greeting,
    })
  )
);
```

## Implement and serve it

`HttpRouter.toWebHandler` turns the routes into a function from `Request` to `Response`, which works on Cloudflare Workers, Bun and Node.js.

```ts title="server.ts"
import { Effect, Layer, Schema } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import {
  HttpApi,
  HttpApiBuilder,
  HttpApiEndpoint,
  HttpApiGroup,
} from "effect/http-api";

const Api = HttpApi.make("app").add(
  HttpApiGroup.make("greetings").add(
    HttpApiEndpoint.get("hello", "/hello/:name", {
      params: { name: Schema.String },
      success: Schema.Struct({ message: Schema.String }),
    })
  )
);

const Greetings = HttpApiBuilder.group(Api, "greetings", (handlers) =>
  handlers.handle("hello", ({ params }) =>
    Effect.succeed({ message: `Hello, ${params.name}` })
  )
);

const Routes = HttpApiBuilder.layer(Api, {
  openapiPath: "/openapi.json",
}).pipe(Layer.provide(Greetings), Layer.provide(HttpServer.layerServices));

export const { handler } = HttpRouter.toWebHandler(Routes);
```

## Go further

The official [HttpApi article](https://effect.website/blog/module-of-the-week/http-api) adds middleware, a typed client and documentation pages.
