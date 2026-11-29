/**
 * Lets the app import Markdown entries as data: `entry.md?meta` is the front
 * matter, `entry.md?entry` is the whole compiled document.
 */
import { Effect } from "effect";
import type { Plugin } from "vite-plus";
import { compileEntry } from "../src/content/compile.ts";

const request = /\/entries\/[^?]+\.md\?(?<kind>meta|entry)$/u;

export const contentPlugin = (): Plugin => ({
  enforce: "pre",
  name: "effect-directory:content",
  transform: {
    filter: { id: request },
    async handler(source, id) {
      const [file = ""] = id.split("?");
      const kind = request.exec(id)?.groups?.kind;
      const compiled = await Effect.runPromise(compileEntry(file, source));
      const data = kind === "meta" ? compiled.entry : compiled;

      return {
        code: `export default ${JSON.stringify(data)};`,
        map: null,
        moduleType: "js",
      };
    },
  },
});
