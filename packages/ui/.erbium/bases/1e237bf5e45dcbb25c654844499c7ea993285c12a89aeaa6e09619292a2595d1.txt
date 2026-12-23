import { iconSymbols } from "@erbium-ui/icons/symbols";

const markup = `<svg xmlns="http://www.w3.org/2000/svg">${Object.values(iconSymbols).join("")}</svg>`;

/**
 * Puts every icon in the page, for apps that do not build with Vite. With Vite, use the
 * `@erbium-ui/icons/vite` plugin instead, which serves them as one cached file.
 */
const IconSprite = () => (
  <div
    data-slot="icon-sprite"
    aria-hidden="true"
    className="pointer-events-none absolute size-0 overflow-hidden"
    // oxlint-disable-next-line react/no-danger -- The markup is generated from SVG files in the source, never from user input.
    dangerouslySetInnerHTML={{ __html: markup }}
  />
);

export { IconSprite };
