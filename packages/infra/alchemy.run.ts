/**
 * Deploys the site to Cloudflare Workers with static assets. The `prod` stage
 * serves effect.directory; the `preview` stage serves a workers.dev URL, which
 * the site marks `noindex`.
 */
import * as Cloudflare from "@alchemy.run/cloudflare";
import { assets, compatibilityDate } from "@effect-directory/web/worker-config";
import * as Alchemy from "alchemy";
import { Effect, Schema } from "effect";

const Stage = Schema.Literals(["prod", "preview"]);

export default Alchemy.Stack(
  "EffectDirectory",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* effectDirectory() {
    // Alchemy defaults to a per-user stage, which must not create a Worker here.
    const stage = yield* Schema.decodeUnknownEffect(Stage)(
      (yield* Alchemy.Stack).stage
    ).pipe(Effect.orDie);

    const production = stage === "prod";

    const web = yield* Cloudflare.Website.Vite("Web", {
      assets,
      compatibility: { date: compatibilityDate },
      // Creates the DNS record and certificate. The zone must be in the account.
      domain: production ? "effect.directory" : undefined,
      // The build reads these packages from disk, so edits to them redeploy.
      memo: {
        workspaces: [
          { cwd: "../../packages/content" },
          { cwd: "../../packages/icons" },
          { cwd: "../../packages/ui" },
        ],
      },
      name: production ? "effect-directory" : "effect-directory-preview",
      observability: {
        enabled: true,
        logs: {
          enabled: true,
          headSamplingRate: 1,
          invocationLogs: true,
          persist: true,
        },
        redactQueryString: true,
        traces: { enabled: false },
      },
      rootDir: `${import.meta.dirname}/../../apps/web`,
      workersDev: production
        ? false
        : { enabled: true, previewsEnabled: false },
    });

    return { url: web.url.as<string>() };
  })
);
