/** Picks Markdown only for clients that ask for it by name. */
const quality = (accept: string, type: string) => {
  const range = accept
    .split(",")
    .map((entry) => entry.split(";").map((part) => part.trim().toLowerCase()))
    .find(([name]) => name === type);

  if (range === undefined) {
    return 0;
  }

  const weight = range.find((part) => part.startsWith("q="));

  return weight === undefined ? 1 : Number(weight.slice(2)) || 0;
};

/** Browsers and `*\/*` keep getting HTML. */
export const prefersMarkdown = (accept: string) => {
  const markdown = quality(accept, "text/markdown");

  return markdown > 0 && markdown >= quality(accept, "text/html");
};

const contentTypes = {
  ico: "image/x-icon",
  json: "application/json; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  png: "image/png",
  svg: "image/svg+xml",
  txt: "text/plain; charset=utf-8",
  webmanifest: "application/manifest+json",
  xml: "application/xml; charset=utf-8",
} as const;

const isExtension = (value: string): value is keyof typeof contentTypes =>
  Object.hasOwn(contentTypes, value);

/** The content type of a published file, or nothing for a page. */
export const fileContentType = (pathname: string) => {
  const extension = /\.(?<extension>[a-z0-9]+)$/u.exec(pathname)?.groups
    ?.extension;

  return extension !== undefined && isExtension(extension)
    ? contentTypes[extension]
    : undefined;
};
