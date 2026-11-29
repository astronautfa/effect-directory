---
title: "Distilled"
description: "Effect-native TypeScript SDKs for cloud providers, generated from each provider's API description with typed errors and retries."
category: "library"
url: "https://distilled.cloud"
repository: "https://github.com/alchemy-run/distilled"
maintainer: "alchemy-run"
license: "Apache-2.0"
createdAt: "2023-01-17"
addedAt: "2026-11-29"
tags: [cloud, sdk, aws, cloudflare]
---

Distilled generates Effect-native SDKs from the API descriptions that cloud providers publish, so every operation has a typed input, a typed output and a list of the errors it can return.

## Highlights

- Handle specific failures with `Effect.catchTag`.
- Throttling and transient failures retry by default, with a replaceable policy.
- Paginated operations are also available as a `Stream`.
- Each service has its own import path, so bundles stay small.
