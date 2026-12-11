import { cva } from "class-variance-authority";

import { buttonSizes } from "@effect-directory/ui/lib/classes/button";

const toggleVariants = cva(
  "group/toggle touch-target inline-flex items-center justify-center rounded-lg border border-transparent text-control whitespace-nowrap transition-button duration-150 outline-none hover:text-foreground disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none data-disabled:pointer-events-none data-disabled:opacity-50 engaged:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    defaultVariants: {
      size: "default",
      variant: "default",
    },
    variants: {
      size: buttonSizes,
      variant: {
        /* Flat at rest; selection presses a control surface into its plane. */
        default: "surface-flat engaged:surface-control",
        /* Raised at rest; selection presses the same surface into its surrounding plane. */
        outline: "surface-control",
      },
    },
  }
);

export { toggleVariants };
