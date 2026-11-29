---
title: "Effect docs MCP server"
description: "An MCP server that gives coding agents tools and resources for reading the Effect documentation, run with npx or Docker."
kind: "mcp-server"
url: "https://github.com/tim-smart/effect-mcp"
repository: "https://github.com/tim-smart/effect-mcp"
maintainer: "tim-smart"
license: "MIT"
install: "npx -y effect-mcp@latest"
addedAt: "2026-11-29"
tags: [mcp, agents, documentation]
featured: true
---

## Add it to Claude Code

```sh
claude mcp add effect-docs -- npx -y effect-mcp@latest
```

Other MCP clients can run the same command, or the `timsmart/effect-mcp` Docker image.

> [!NOTE]
> The latest npm release, 0.1.16, dates from October 2025, before Effect 4.0. Check that the documentation it returns matches your version.
