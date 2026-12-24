import { cva } from "class-variance-authority";

import { controlIconVariants, controlSizeVariants } from "@effect-directory/ui/lib/classes/control";

const buttonSizes = {
  default: controlSizeVariants({ size: "default" }),
  icon: controlIconVariants({ size: "default" }),
  "icon-lg": controlIconVariants({ size: "lg" }),
  "icon-sm": `${controlIconVariants({ size: "sm" })} rounded-button-sm`,
  "icon-xs": `${controlIconVariants({ size: "xs" })} rounded-button-xs`,
  lg: controlSizeVariants({ size: "lg" }),
  sm: `${controlSizeVariants({ size: "sm" })} rounded-button-sm`,
  xs: `${controlSizeVariants({ size: "xs" })} rounded-button-xs`,
};

/* Each variant names one surface; hover, press, engaged, invalid, and
   disabled states come from the surface itself. */
const buttonVariants = cva(
  "group/button touch-target inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent text-control whitespace-nowrap transition-button duration-150 outline-none select-none disabled:pointer-events-none disabled:opacity-50 *:data-[slot=spinner]:order-first motion-reduce:transition-none data-disabled:pointer-events-none data-disabled:opacity-50 data-[button-state=loading]:data-disabled:opacity-100 data-[button-state=success]:data-disabled:opacity-100 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    defaultVariants: {
      size: "default",
      variant: "default",
    },
    variants: {
      size: buttonSizes,
      variant: {
        default: "surface-fill-primary text-primary-foreground",
        error: "surface-fill-error text-error-foreground",
        embedded:
          "border-0 bg-transparent text-muted-foreground shadow-none focus-inset hover:text-foreground active:text-foreground",
        ghost: "surface-flat hover:text-foreground engaged:text-foreground",
        "ghost-error": "surface-ghost-error-soft text-error-soft-foreground",
        "ghost-info": "surface-ghost-info-soft text-info-soft-foreground",
        "ghost-success":
          "surface-ghost-success-soft text-success-soft-foreground",
        "ghost-warning":
          "surface-ghost-warning-soft text-warning-soft-foreground",
        info: "surface-fill-info text-info-foreground",
        link: "text-link underline-offset-4 hover:underline",
        outline: "surface-control text-foreground",
        secondary: "surface-flat bg-secondary text-secondary-foreground",
        success: "surface-fill-success text-success-foreground",
        warning: "surface-fill-warning text-warning-foreground",
      },
    },
  }
);

export { buttonSizes, buttonVariants };
