import { spriteSheet } from "@erbium/icons/sprite";

const IconSprite = () => (
  <div
    data-slot="icon-sprite"
    aria-hidden="true"
    className="pointer-events-none absolute size-0 overflow-hidden"
    // oxlint-disable-next-line react/no-danger -- The markup is generated from the package's authored SVG assets, never from user input.
    dangerouslySetInnerHTML={{ __html: spriteSheet }}
  />
);

export { IconSprite };
