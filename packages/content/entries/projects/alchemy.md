---
title: "Alchemy"
description: "Infrastructure as Effects: declare cloud resources and the application code that uses them in one type-safe TypeScript program."
category: "infrastructure"
url: "https://alchemy.run"
repository: "https://github.com/alchemy-run/alchemy"
maintainer: "alchemy-run"
license: "Apache-2.0"
createdAt: "2025-10-22"
addedAt: "2026-11-29"
tags: [infrastructure, cloudflare, aws, deployment]
featured: true
---

Alchemy describes cloud infrastructure and application logic as a single Effect program. Resources are values, so the code that reads a bucket or a queue is typed against the resource that was declared.

## Where it fits

Use it when you want deployments to be ordinary TypeScript with the same error handling and dependency model as the rest of your application.

## A stack

This site deploys with Alchemy. Its [infrastructure package](https://github.com/astronautfa/effect-directory/tree/main/packages/infra) is a small, complete example of publishing a Vite application to Cloudflare.

## Learn more

The [Cloudflare tutorial](https://alchemy.run/cloudflare/tutorial/part-1) walks through a first deployment.
