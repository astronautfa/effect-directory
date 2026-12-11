import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import { animateItems } from "@effect-directory/ui/lib/animate-layout";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Separator } from "@effect-directory/ui/components/separator";

const itemGroupVariants = cva(
  "group/item-group flex w-full flex-col has-[>[data-slot=item][data-selected]]:gap-0 [&>[data-slot=item][data-selected=true]]:rounded-lg [&>[data-slot=item][data-selected=true]]:[--surface-tint:var(--accent-selected)] [&>[data-slot=item][data-selected=true]+[data-slot=item][data-selected=true]]:rounded-t-none [&>[data-slot=item][data-selected=true]:has(+[data-slot=item][data-selected=true])]:rounded-b-none",
  {
    defaultVariants: {
      variant: "default",
    },
    variants: {
      variant: {
        default:
          "gap-group has-data-[size=sm]:gap-related has-data-[size=xs]:gap-related has-[>[data-slot=item-separator]]:gap-0",
        panel:
          "gap-0 overflow-hidden rounded-xl surface-panel text-card-foreground",
      },
    },
  }
);

const ItemGroup = ({
  className,
  variant = "default",
  ref,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof itemGroupVariants>) => (
  <div
    ref={useMergedRefs(ref, animateItems)}
    data-slot="item-group"
    data-variant={variant}
    className={cn(itemGroupVariants({ className, variant }))}
    {...props}
  />
);

const ItemSeparator = ({
  className,
  ...props
}: React.ComponentProps<typeof Separator>) => (
  <Separator
    data-slot="item-separator"
    orientation="horizontal"
    variant="inset"
    className={cn(
      "my-2 group-data-[variant=panel]/item-group:mx-1 group-data-[variant=panel]/item-group:my-0",
      className
    )}
    {...props}
  />
);

const itemVariants = cva(
  "group/item flex w-full flex-wrap items-center rounded-lg border border-transparent text-caption transition-button duration-150 outline-none group-data-[variant=panel]/item-group:rounded-none group-data-[variant=panel]/item-group:border-0 group-data-[variant=panel]/item-group:bg-transparent group-data-[variant=panel]/item-group:px-panel group-data-[variant=panel]/item-group:py-panel group-data-[variant=panel]/item-group:shadow-none group-data-[variant=panel]/item-group:focus-inset motion-reduce:transition-none",
  {
    defaultVariants: {
      size: "default",
      variant: "default",
    },
    variants: {
      size: {
        default: "gap-group p-panel",
        sm: "gap-related p-panel-sm",
        xs: "gap-related px-2.5 py-2 in-data-[slot=menu-content]:p-0",
      },
      variant: {
        card: "surface-panel text-card-foreground",
        default: "surface-flat",
      },
    },
  }
);

const Item = ({
  className,
  variant = "default",
  size = "default",
  render,
  ...props
}: useRender.ComponentProps<"div"> & VariantProps<typeof itemVariants>) =>
  useRender({
    render,
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(itemVariants({ className, size, variant })),
      },
      props
    ),
    state: {
      size,
      variant,
      slot: "item",
    },
  });

const itemMediaVariants = cva(
  "flex shrink-0 items-center justify-center gap-related group-has-data-[slot=item-description]/item:translate-y-0.5 group-has-data-[slot=item-description]/item:self-start [&_svg]:pointer-events-none",
  {
    defaultVariants: {
      variant: "default",
    },
    variants: {
      variant: {
        default: "bg-transparent",
        icon: "[&_svg:not([class*='size-'])]:size-4",
        image:
          "image-hairline size-10 overflow-hidden rounded-sm group-data-[size=sm]/item:size-8 group-data-[size=xs]/item:size-6 [&_img]:size-full [&_img]:object-cover",
      },
    },
  }
);

const ItemMedia = ({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof itemMediaVariants>) => (
  <div
    data-slot="item-media"
    data-variant={variant}
    className={cn(itemMediaVariants({ className, variant }))}
    {...props}
  />
);

const ItemContent = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="item-content"
    className={cn(
      "flex min-w-0 flex-1 flex-col gap-tight group-data-[size=xs]/item:gap-0 [&+[data-slot=item-content]]:flex-none",
      className
    )}
    {...props}
  />
);

const ItemTitle = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="item-title"
    className={cn(
      "line-clamp-1 flex w-fit items-center gap-related text-control underline-offset-4 has-data-[slot=badge]:overflow-visible",
      className
    )}
    {...props}
  />
);

const ItemDescription = ({
  className,
  ...props
}: React.ComponentProps<"p">) => (
  <p
    data-slot="item-description"
    className={cn(
      "inline-links line-clamp-2 text-start text-caption font-normal text-muted-foreground group-data-[size=xs]/item:text-metadata",
      className
    )}
    {...props}
  />
);

const ItemActions = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="item-actions"
    className={cn("flex shrink-0 items-center gap-related", className)}
    {...props}
  />
);

const ItemHeader = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="item-header"
    className={cn(
      "flex basis-full items-center justify-between gap-related",
      className
    )}
    {...props}
  />
);

const ItemFooter = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="item-footer"
    className={cn(
      "flex basis-full items-center justify-between gap-related rounded-md bg-footer carve-top p-2",
      className
    )}
    {...props}
  />
);

export {
  Item,
  ItemMedia,
  ItemContent,
  ItemActions,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
  ItemDescription,
  ItemHeader,
  ItemFooter,
};
