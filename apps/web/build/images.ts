/** Social cards and app icons, drawn with Takumi at build time. */
import { Effect, FileSystem, Schema } from "effect";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { render } from "takumi-js";
import { container, image, text } from "takumi-js/helpers";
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
const fontFiles = [
  ["Inter", "@fontsource-variable/inter/files/inter-latin-opsz-normal.woff2"],
  [
    "JetBrains Mono",
    "@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  ],
] as const;

// The dark Erbium theme, as in `packages/ui/src/styles/theme.css`.
const colors = {
  accent: "oklch(72.673691% 0.13665294 299.14938deg)",
  background: site.themeColor,
  border: "oklch(89.409654% 0.00970052 93.578683deg / 12%)",
  foreground: "oklch(87.87469% 0.01809873 92.700936deg)",
  muted: "oklch(69.207701% 0.01490549 248.0435deg)",
} as const;

export const loadImageAssets = Effect.gen(function* loadImageAssets() {
  const fs = yield* FileSystem.FileSystem;
  const fonts = yield* Effect.forEach(fontFiles, ([name, file]) =>
    fs
      .readFile(resolve(file))
      .pipe(Effect.map((data) => ({ data, name })))
  );
  const dataUrl = (path: string) =>
    fs
      .readFileString(publicFile(path))
      .pipe(
        Effect.map(
          (svg) =>
            `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
        )
      );
  return {
    fonts,
    icon: yield* dataUrl("favicon.svg"),
    mark: yield* dataUrl("brand/effect-logomark-white.svg"),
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

const longTitle = 34;

export const socialImage = (page: SitePage, assets: ImageAssets) => {
  const tags = page.tags.slice(0, 4);
  const card = container({
    children: [
      container({
        children: [
          image({ height: 56, src: assets.mark, width: 56 }),
          text(site.name, { color: colors.foreground, fontSize: 32 }),
        ],
        // Clear space of half the mark's height, per the brand guidelines.
        style: { alignItems: "center", display: "flex", gap: 28 },
      }),
      container({
        children: [
          text(page.eyebrow, {
            color: colors.accent,
            fontFamily: "JetBrains Mono",
            fontSize: 26,
          }),
          text(page.title, {
            color: colors.foreground,
            fontSize: page.title.length > longTitle ? 62 : 82,
            fontWeight: 700,
            lineClamp: 3,
            lineHeight: 1.1,
            textWrap: "balance",
          }),
          text(page.description, {
            color: colors.muted,
            fontSize: 30,
            lineClamp: 3,
            lineHeight: 1.4,
          }),
        ],
        style: { display: "flex", flexDirection: "column", gap: 24 },
      }),
      container({
        children: tags.map((tag) =>
          text(tag, {
            border: `1px solid ${colors.border}`,
            borderRadius: 999,
            color: colors.muted,
            fontFamily: "JetBrains Mono",
            fontSize: 22,
            padding: "8px 20px",
          })
        ),
        style: { display: "flex", gap: 14, minHeight: 46 },
      }),
    ],
    style: {
      backgroundColor: colors.background,
      display: "flex",
      flexDirection: "column",
      fontFamily: "Inter",
      height: "100%",
      justifyContent: "space-between",
      padding: 72,
      width: "100%",
    },
  });

  return draw(page.path, card, {
    ...imageSize,
    fonts: assets.fonts,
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
