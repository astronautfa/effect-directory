const repository = "https://github.com/astronautfa/effect-directory";

export const site = {
  repository,
  description:
    "A community directory of Effect-TS projects, agent skills, tools, tutorials and places to talk, written in Markdown and reviewed on GitHub.",
  host: "effect.directory",
  name: "Effect.directory",
  /** The dark canvas of the Erbium theme, for browser chrome and images. */
  themeColor: "#121212",
  url: "https://effect.directory",
} as const;

export const absoluteUrl = (path: string) =>
  path === "/" ? `${site.url}/` : `${site.url}${path}`;
