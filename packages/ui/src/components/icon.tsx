import { iconHref } from "@erbium-ui/icons";
import type { IconName } from "@erbium-ui/icons";
import type { ComponentProps } from "react";

import { iconClassName } from "@effect-directory/ui/lib/classes/icon";
import { cn } from "@effect-directory/ui/lib/erbium-utils";

type IconProps = Omit<
  ComponentProps<"svg">,
  "children" | "dangerouslySetInnerHTML" | "viewBox"
> & {
  name: IconName;
};

/** Draws an icon of the Erbium set, or one the app adds with the `@erbium-ui/icons` Vite plugin. */
const Icon = ({ name, className, ...props }: IconProps) => (
  // Size comes from width/height attributes so a parent's
  // `[&_svg:not([class*='size-'])]:size-*` rule can resize the icon. The symbol has the viewBox
  // and fills whatever size that gives.
  // A loading skeleton takes the icon's radius, so `rounded-full` draws it as a dot instead of a
  // square; `overflow-visible` keeps that radius from clipping the glyph itself.
  <svg
    aria-hidden="true"
    focusable="false"
    width={16}
    height={16}
    data-slot="icon"
    {...props}
    className={cn(iconClassName, className)}
  >
    <use href={iconHref(name)} />
  </svg>
);

export { Icon };

export type { IconProps };
