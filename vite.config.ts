import { recommended as effect } from "@effect/tsgo/oxlint-presets";
import oxfmt from "ultracite/oxfmt";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import jsPlugins, { jsPluginSettings } from "ultracite/oxlint/js-plugins";
import react from "ultracite/oxlint/react";
import shadcn from "ultracite/oxlint/shadcn";
import tanstack from "ultracite/oxlint/tanstack";
import tanstackJsPlugins from "ultracite/oxlint/tanstack/js-plugins";
import vitest from "ultracite/oxlint/vitest";
import { defineConfig } from "vite-plus";

// Third-party source this repository vendors. Erbium manages `packages/ui/src`
// and tracks it against upstream, so reformatting it would break updates.
const vendored = [
  "packages/ui/src/**",
  "packages/icons/src/**",
  "**/.erbium/**",
  "**/.agents/**",
  "**/.claude/**",
  "**/routeTree.gen.ts",
];

// eslint-plugin-sonarjs leaves choosing test files to the lint config, and
// Ultracite enables these rules everywhere, so scope them to tests.
const testOnlyRules = [
  "sonarjs/no-debug-commands-in-ui-tests",
  "sonarjs/no-empty-test-file",
  "sonarjs/no-fixed-wait-in-tests",
  "sonarjs/prefer-cypress-should",
] as const;

const testRules = (severity: "off" | "error") =>
  Object.fromEntries(testOnlyRules.map((rule) => [rule, severity]));

export default defineConfig({
  fmt: {
    ...oxfmt,
    ignorePatterns: [...(oxfmt.ignorePatterns ?? []), ...vendored],
    sortImports: {
      ...oxfmt.sortImports,
      newlinesBetween: false,
    },
    sortTailwindcss: {
      ...oxfmt.sortTailwindcss,
      stylesheet: "./packages/ui/src/styles/globals.css",
    },
  },
  lint: {
    // Later presets win. anti-slop and shadcn turn off rules that conflict
    // with theirs, and the Effect preset enables type-aware Effect checks.
    env: core.env,
    extends: [
      core,
      react,
      tanstack,
      vitest,
      jsPlugins,
      tanstackJsPlugins,
      antiSlop,
      shadcn,
      effect,
    ],
    ignorePatterns: [...(core.ignorePatterns ?? []), ...vendored],
    jsPlugins: [
      ...(jsPlugins.jsPlugins ?? []),
      ...(shadcn.jsPlugins ?? []),
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
    ],
    options: { typeAware: true, typeCheck: true },
    // Where a preset rule conflicts with how Effect or TanStack code is
    // written, it is settled here. A one-off exception is a disable comment
    // that says why.
    overrides: [
      { files: ["**/*.test.{ts,tsx}"], rules: testRules("error") },
      {
        files: ["apps/web/src/server/**"],
        rules: {
          // The JSON API is built on `effect/http` and `effect/http-api`,
          // which are still unstable. Their version is pinned in the catalog.
          "effecttsgo/unstable-api-usage": "off",
        },
      },
      {
        files: ["apps/web/src/server/api.ts"],
        // An HTTP API declares its errors, groups and root as classes, which
        // read best side by side.
        rules: { "eslint/max-classes-per-file": "off" },
      },
    ],
    rules: {
      ...testRules("off"),
      // A schema and its type share one name. TypeScript already reports real
      // redeclarations.
      "eslint/no-redeclare": "off",
      // TanStack Router's `notFound()` is thrown, and is not an `Error`.
      "typescript/only-throw-error": [
        "error",
        {
          allow: [
            {
              from: "package",
              name: "NotFoundError",
              package: "@tanstack/router-core",
            },
          ],
        },
      ],
      // Effect's `Schema.TaggedError<Self>()` is a class factory. This rule
      // reads it as an unconstructed error, and its fix adds a `new` that
      // crashes the server.
      "unicorn/throw-new-error": "off",
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    settings: {
      ...jsPluginSettings,
      shadcn: {
        ui: ["@effect-directory/ui/components"],
        variantFunctions: ["buttonVariants", "badgeVariants"],
      },
    },
  },
  staged: {
    "*": "effect-tsgo vp check --fix",
  },
  test: {
    include: ["apps/**/*.test.{ts,tsx}", "packages/**/*.test.{ts,tsx}"],
    exclude: ["**/node_modules/**", "**/dist/**", "packages/ui/**"],
    // There are no tests yet, and that should not fail `bun run ready`.
    passWithNoTests: true,
  },
});
