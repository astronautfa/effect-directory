import { Input as InputPrimitive } from "@base-ui/react/input";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import { inputControlClassName } from "@effect-directory/ui/lib/classes/input";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Button } from "@effect-directory/ui/components/button";
import { Spinner } from "@effect-directory/ui/components/spinner";
import { Textarea } from "@effect-directory/ui/components/textarea";

const inputGroupAddonVariants = cva(
  "flex h-auto cursor-text items-center justify-center gap-related py-1.5 text-control-sm text-muted-foreground select-none [&>kbd]:rounded-inset-5 [&>svg:not([class*='size-'])]:size-4",
  {
    defaultVariants: {
      align: "inline-start",
    },
    variants: {
      align: {
        "block-end":
          "order-last w-full justify-start px-2.5 pb-2 group-has-[>input]/input-group:pb-2",
        "block-start":
          "order-first w-full justify-start px-2.5 pt-2 group-has-[>input]/input-group:pt-2",
        "inline-end":
          "order-last py-0 pe-2 has-[>button]:me-[-0.3rem] has-[>kbd]:me-[-0.15rem]",
        "inline-start":
          "order-first py-0 ps-2 has-[>button]:ms-[-0.3rem] has-[>kbd]:ms-[-0.15rem]",
      },
    },
  }
);

// Elements in an addon that handle their own pointer input.
const interactiveSelector =
  "a, button, input, label, select, textarea, [contenteditable], [role='button'], [role='combobox'], [role='listbox']";

const InputGroupAddon = ({
  className,
  align = "inline-start",
  onMouseDown,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof inputGroupAddonVariants>) => (
  <div
    role="presentation"
    data-slot="input-group-addon"
    data-align={align}
    className={cn(inputGroupAddonVariants({ align }), className)}
    onMouseDown={(event) => {
      onMouseDown?.(event);

      const interactive =
        event.target instanceof Element
          ? event.target.closest(interactiveSelector)
          : null;

      if (
        event.defaultPrevented ||
        (interactive && event.currentTarget.contains(interactive))
      ) {
        return;
      }

      // Keep focus in the control: focusing on mousedown, not click, avoids a
      // blur that would flash the ring and mark a Field as touched.
      event.preventDefault();
      event.currentTarget.parentElement
        ?.querySelector<HTMLElement>(":scope > :is(input, textarea)")
        ?.focus();
    }}
    {...props}
  />
);

const InputGroup = ({
  children,
  className,
  loading = false,
  "aria-busy": ariaBusy,
  ...props
}: React.ComponentProps<"fieldset"> & { loading?: boolean }) => (
  <fieldset
    data-slot="input-group"
    aria-busy={loading || ariaBusy}
    data-loading={loading ? "" : undefined}
    className={cn(
      "group/input-group relative m-0 flex min-h-control w-full min-w-0 items-center gap-tight rounded-lg border surface-field p-0 transition-button duration-150 outline-none in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-[[data-slot][aria-invalid=true]]:surface-invalid has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-slot=input-group-control][data-disabled]]:opacity-50 has-[>textarea]:h-auto data-loading:*:data-[slot=input-group-control]:ps-8 motion-reduce:transition-none has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pe-1.5 has-[>[data-align=inline-start]]:[&>input]:ps-1.5",
      className
    )}
    {...props}
  >
    {children}
    {loading && (
      <InputGroupAddon className="absolute inset-s-0 top-0 min-h-control">
        <Spinner aria-hidden size="sm" />
      </InputGroupAddon>
    )}
  </fieldset>
);

const inputGroupButtonVariants = cva(
  "flex control-embedded items-center gap-tight text-control-sm shadow-none",
  {
    defaultVariants: {
      size: "xs",
    },
    variants: {
      size: {
        "icon-sm": "size-control-sm p-0 has-[>svg]:p-0",
        "icon-xs": "size-control-xs rounded-inset-3 p-0 has-[>svg]:p-0",
        sm: "",
        xs: "min-h-control-xs gap-tight rounded-inset-3 px-1.5 [&>svg:not([class*='size-'])]:size-3.5",
      },
    },
  }
);

const InputGroupButton = ({
  className,
  type = "button",
  variant = "ghost",
  size = "xs",
  ...props
}: Omit<React.ComponentProps<typeof Button>, "size" | "type"> &
  VariantProps<typeof inputGroupButtonVariants> & {
    type?: "button" | "submit" | "reset";
  }) => (
  <Button
    type={type}
    size={size ?? "xs"}
    variant={variant}
    className={cn(inputGroupButtonVariants({ size }), className)}
    {...props}
  />
);

const InputGroupText = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    className={cn(
      "flex items-center gap-related text-caption text-muted-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
      className
    )}
    {...props}
  />
);

/**
 * The group owns the surface, so the control paints none: a control with an interactive role,
 * such as a combobox input, would otherwise tint only its own box on hover. The group takes those
 * states from the control instead.
 */
const InputGroupInput = ({
  className,
  ...props
}: React.ComponentProps<"input">) => (
  <InputPrimitive
    data-slot="input-group-control"
    className={cn(
      inputControlClassName,
      // -my-px lets the control overlap the group's border, so the group is as tall as an Input.
      "-my-px flex-1",
      className
    )}
    {...props}
  />
);

const InputGroupTextarea = ({
  className,
  ...props
}: React.ComponentProps<"textarea">) => (
  <Textarea
    data-slot="input-group-control"
    className={cn(
      "flex-1 resize-none rounded-none border-0 bg-transparent py-2 shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent disabled:opacity-100",
      className
    )}
    {...props}
  />
);

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupInput,
  InputGroupTextarea,
};
