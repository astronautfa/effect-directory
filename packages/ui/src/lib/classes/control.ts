import { cva } from "class-variance-authority";

/**
 * The geometry each step of the control ladder contributes. Field variants use only this,
 * because editable text keeps its own `text-field` role and does not scale its icons.
 */
const controlGeometrySizes = {
  xs: "control-size-xs",
  sm: "control-size-sm",
  default: "control-size",
  lg: "control-size-lg",
} as const;

export const controlGeometryVariants = cva("", {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: controlGeometrySizes,
  },
});

/**
 * A complete control size: geometry, text role, and the icon size proportioned to the control.
 * Buttons, toggles, and triggers all start here; a component adds its own surface, corner, and
 * layout classes. Keeping the ladder in one recipe lets every primitive share the same steps.
 */
export const controlSizeVariants = cva("", {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: {
      xs: `${controlGeometrySizes.xs} text-control-sm [&_svg:not([class*='size-'])]:size-control-icon-sm`,
      sm: `${controlGeometrySizes.sm} text-control-sm [&_svg:not([class*='size-'])]:size-control-icon-sm`,
      default: `${controlGeometrySizes.default} text-control-sm [&_svg:not([class*='size-'])]:size-control-icon`,
      lg: `${controlGeometrySizes.lg} text-control [&_svg:not([class*='size-'])]:size-control-icon-lg`,
    },
  },
});

/**
 * The square counterpart of `controlSizeVariants`: icon-only controls take one ladder step for
 * their box and the same step's icon. Buttons, toggles, and embedded field actions share it.
 */
export const controlIconVariants = cva("", {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: {
      xs: "size-control-xs [&_svg:not([class*='size-'])]:size-control-icon-sm",
      sm: "size-control-sm [&_svg:not([class*='size-'])]:size-control-icon-sm",
      default: "size-control [&_svg:not([class*='size-'])]:size-control-icon",
      lg: "size-control-lg [&_svg:not([class*='size-'])]:size-control-icon-lg",
    },
  },
});

/**
 * A trigger is a control that opens a popup: select, cascader, and date picker share this
 * surface and geometry so their compact steps stay aligned. Callers add layout details such as
 * `justify-between`, field validity, or a width.
 */
export const triggerVariants = cva(
  "group/disclosure touch-target flex w-fit min-w-0 items-center rounded-lg border surface-control whitespace-nowrap transition-button duration-150 outline-none select-none data-placeholder:text-muted-foreground motion-reduce:transition-none data-disabled:cursor-not-allowed data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    defaultVariants: {
      size: "default",
    },
    variants: {
      size: {
        default: controlSizeVariants({ size: "default" }),
        sm: `${controlSizeVariants({ size: "sm" })} rounded-button-xs`,
      },
    },
  }
);
