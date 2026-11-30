/** Social cards and app icons, drawn with Takumi at build time. */
import { Effect, FileSystem, Schema } from "effect";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { render } from "takumi-js";
import { container, image, text } from "takumi-js/helpers";
import { deathSkullPath } from "../src/components/death-skull-shape.ts";
import { homeTitleLines } from "../src/content/pages.ts";
import type { SitePage } from "../src/content/pages.ts";
import { imageSize } from "../src/seo/head.ts";
import { site } from "../src/site.ts";

export class ImageError extends Schema.TaggedError<ImageError>()("ImageError", {
  cause: Schema.Defect(),
  name: Schema.String,
}) {}

const resolve = createRequire(import.meta.url).resolve;

const publicFile = (path: string) =>
  fileURLToPath(new URL(`../public/${path}`, import.meta.url));

// The typefaces the pages use, as set in `src/styles.css`.
const fontFile = "@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2";

// The dark Erbium theme, as in `packages/ui/src/styles/theme.css`.
const foreground = "oklch(87.87469% 0.01809873 92.700936deg)";

const svgDataUrl = (svg: string) =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

const themeFile = fileURLToPath(
  new URL("../../../packages/ui/src/styles/theme.css", import.meta.url)
);

export const loadImageAssets = Effect.gen(function* loadImageAssets() {
  const fs = yield* FileSystem.FileSystem;
  const font = yield* fs.readFile(resolve(fontFile));
  const theme = yield* fs.readFileString(themeFile);
  const darkTheme = /\.dark\s*\{([^}]*)\}/u.exec(theme)?.[1];
  const errorColor = /--error:\s*([^;]+);/u.exec(darkTheme ?? "")?.[1];

  if (errorColor === undefined) {
    return yield* new ImageError({
      cause: new Error("The dark theme is missing its --error token"),
      name: "Homepage skull",
    });
  }

  const dataUrl = (path: string) =>
    fs.readFileString(publicFile(path)).pipe(Effect.map(svgDataUrl));

  const logo = yield* fs.readFileString(publicFile("brand/effect-logo-white.svg"));

  return {
    font,
    logo: svgDataUrl(logo.replaceAll('fill="white"', `fill="${foreground}"`)),
    skull: svgDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path fill="${errorColor}" d="${deathSkullPath}"/></svg>`
    ),
    icon: yield* dataUrl("favicon.svg"),
    logomark: yield* dataUrl("brand/effect-logomark-white.svg"),
  };
});

export type ImageAssets = Effect.Success<typeof loadImageAssets>;

const draw = (
  name: string,
  node: Parameters<typeof render>[0],
  options: Parameters<typeof render>[1]
) =>
  Effect.tryPromise({
    catch: (cause) => new ImageError({ cause, name }),
    try: async () => new Uint8Array(await render(node, options)),
  });

const railInset = 48;
const ruleInset = 56;
const ruleOffsets = [ruleInset, imageSize.height - ruleInset];
const railOffsets = [railInset, imageSize.width - railInset];
const carve = (direction: "right" | "bottom") =>
  `linear-gradient(to ${direction}, #080808 0 50%, #39352f 50% 100%)`;

/** The site shell extends its rails past each rule and marks the crossings. */
const shellLines = () => [
  ...railOffsets.map((left) =>
    container({
      style: {
        backgroundImage: carve("right"),
        height: imageSize.height,
        left: left - 1,
        position: "absolute",
        top: 0,
        width: 2,
      },
    })
  ),
  ...ruleOffsets.map((top) =>
    container({
      style: {
        backgroundImage: carve("bottom"),
        height: 2,
        left: 0,
        position: "absolute",
        top: top - 1,
        width: imageSize.width,
      },
    })
  ),
  ...ruleOffsets.flatMap((top) =>
    railOffsets.map((left) =>
      container({
        style: {
          backgroundColor: "#b798e0",
          border: `5px solid ${site.themeColor}`,
          borderRadius: 9,
          height: 18,
          left: left - 9,
          position: "absolute",
          top: top - 9,
          width: 18,
        },
      })
    )
  ),
];

const longTitle = 34;
const contentInset = 84;

const directorySignature = (assets: ImageAssets) =>
  container({
    children: [
      image({ height: 34, src: assets.logomark, width: 34 }),
      text(site.name, { color: foreground, fontSize: 26, fontWeight: 500 }),
    ],
    style: {
      alignItems: "center",
      bottom: 88,
      display: "flex",
      gap: 12,
      left: contentInset,
      opacity: 0.8,
      position: "absolute",
    },
  });

export const socialImage = (page: SitePage, assets: ImageAssets) => {
  const fontSize = page.title.length > longTitle ? 70 : 92;
  const titleStyle = {
    color: foreground,
    fontSize,
    fontWeight: 700,
    lineHeight: 1.1,
  } as const;

  const logoHeight = fontSize * 0.95;
  const title =
    page.path === "/"
      ? [
          container({
            children: [
              text(homeTitleLines[0], titleStyle),
              image({
                height: logoHeight,
                src: assets.logo,
                width: (logoHeight * 583) / 160,
              }),
            ],
            style: { alignItems: "center", display: "flex", gap: fontSize * 0.18 },
          }),
          container({
            children: [
              text(homeTitleLines[1], titleStyle),
              image({ height: fontSize, src: assets.skull, width: fontSize }),
            ],
            style: { alignItems: "center", display: "flex", gap: 12 },
          }),
        ]
      : [text(page.title, { ...titleStyle, lineClamp: 3, textWrap: "balance" })];

  const card = container({
    children: [
      ...shellLines(),
      ...(page.path === "/" ? [] : [directorySignature(assets)]),
      container({
        children: title,
        style: {
          display: "flex",
          flex: 1,
          flexDirection: "column",
          justifyContent: "center",
        },
      }),
    ],
    style: {
      backgroundColor: site.themeColor,
      display: "flex",
      flexDirection: "column",
      fontFamily: "Inter",
      height: "100%",
      padding: `56px ${contentInset}px 80px`,
      position: "relative",
      width: "100%",
    },
  });

  return draw(page.path, card, {
    ...imageSize,
    fonts: [{ data: assets.font, name: "Inter" }],
    format: "png",
  });
};

export const iconImage = (size: number, assets: ImageAssets) =>
  draw(
    `icon ${size}`,
    container({
      children: [image({ height: size, src: assets.icon, width: size })],
      style: { display: "flex", height: "100%", width: "100%" },
    }),
    { format: "png", height: size, width: size }
  );

const headerBytes = 6;
const directoryBytes = 16;

/** An `.ico` file holding one PNG, which every current browser reads. */
export const ico = (png: Uint8Array, size: number) => {
  const offset = headerBytes + directoryBytes;
  const file = new Uint8Array(offset + png.length);
  const view = new DataView(file.buffer);
  // Reserved, type (1 = icon), image count.
  view.setUint16(2, 1, true);
  view.setUint16(4, 1, true);
  view.setUint8(headerBytes, size);
  view.setUint8(headerBytes + 1, size);
  // Colour planes and bits per pixel.
  view.setUint16(headerBytes + 4, 1, true);
  view.setUint16(headerBytes + 6, 32, true);
  view.setUint32(headerBytes + 8, png.length, true);
  view.setUint32(headerBytes + 12, offset, true);
  file.set(png, offset);
  return file;
};
