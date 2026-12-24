import { cva } from "class-variance-authority";

import { controlGeometryVariants, controlIconVariants } from "@effect-directory/ui/lib/classes/control";

/**
 * Editable field geometry. Fields share the control ladder's minimum heights, but keep
 * `text-field` and leave icon sizing to the parts around them.
 */
const fieldSizes = {
  sm: controlGeometryVariants({ size: "sm" }),
  default: controlGeometryVariants({ size: "default" }),
  lg: controlGeometryVariants({ size: "lg" }),
};

const fieldControlBase =
  "min-w-0 text-field outline-none file:inline-flex file:min-h-control-sm file:border-0 file:bg-transparent file:text-control file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed";

/** A control without its own surface, for inputs inside a group that owns the surface. */
export const fieldControlVariants = cva(fieldControlBase, {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: fieldSizes,
  },
});

/** A standalone input without its surface, for inputs whose container owns the frame. */
export const inputControlVariants = cva(`${fieldControlBase} w-full`, {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: fieldSizes,
  },
});

/** A standalone input's geometry and surface, shared by wrappers such as Autocomplete. */
export const inputVariants = cva(
  `${fieldControlBase} w-full rounded-lg border surface-field transition-button duration-150 disabled:opacity-50 motion-reduce:transition-none`,
  {
    defaultVariants: {
      size: "default",
    },
    variants: {
      size: fieldSizes,
    },
  }
);

/**
 * The minimum height of the group that owns a field surface (input groups, number fields,
 * combobox chip fields). Its height follows the control ladder without making the children
 * independent control sizes.
 */
export const fieldGroupVariants = cva("", {
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: {
      sm: "min-h-control-sm",
      default: "min-h-control",
      lg: "min-h-control-lg",
    },
  },
});

export const inputControlClassName = inputControlVariants();
export const inputClassName = inputVariants();

/**
 * An action embedded in an input group. The group owns the field height and surface, so the
 * button stays on the embedded control geometry; its compact steps come from the shared ladder.
 */
export const inputGroupButtonVariants = cva(
  "flex control-embedded items-center gap-tight text-control-sm shadow-none",
  {
    defaultVariants: {
      size: "xs",
    },
    variants: {
      size: {
        "icon-sm": `${controlIconVariants({ size: "sm" })} p-0`,
        "icon-xs": `${controlIconVariants({ size: "xs" })} rounded-inset-3 p-0`,
        sm: controlGeometryVariants({ size: "sm" }),
        xs: `${controlGeometryVariants({ size: "xs" })} rounded-inset-3 [&_svg:not([class*='size-'])]:size-3.5`,
      },
    },
  }
);
