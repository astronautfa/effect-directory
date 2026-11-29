import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { IconName } from "@erbium/icons";
import { Icon } from "@effect-directory/ui/components/icon";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { skeletonBlock } from "@effect-directory/ui/lib/skeleton-hints";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Spinner } from "@effect-directory/ui/components/spinner";

const badgeVariants = cva(
  "group/badge inline-flex min-h-badge w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0 text-control-sm whitespace-nowrap transition-[color,background-color,box-shadow] focus-visible:border-ring has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5 aria-invalid:border-error aria-invalid:ring-[1.5px] aria-invalid:ring-invalid-halo aria-invalid:focus-visible:border-error dark:aria-invalid:border-invalid dark:aria-invalid:focus-visible:border-invalid [&_[data-slot=spinner]]:pointer-events-none [&_[data-slot=spinner]]:size-3! [&>[data-slot=spinner]]:order-first [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    defaultVariants: {
      variant: "default",
    },
    variants: {
      variant: {
        default: "surface-fill-primary text-primary-foreground",
        error: "surface-tint-error-soft text-error-soft-foreground",
        ghost: "surface-flat hover:text-foreground",
        "ghost-error": "surface-ghost-error-soft text-error-soft-foreground",
        "ghost-info": "surface-ghost-info-soft text-info-soft-foreground",
        "ghost-success": "surface-ghost-success-soft text-success-soft-foreground",
        "ghost-warning": "surface-ghost-warning-soft text-warning-soft-foreground",
        info: "surface-tint-info-soft text-info-soft-foreground",
        link: "text-link underline-offset-4 hover:underline",
        outline: "surface-control text-foreground",
        secondary: "surface-flat bg-secondary text-secondary-foreground",
        success: "surface-tint-success-soft text-success-soft-foreground",
        "tag-blue": "surface-tag-blue text-tag-blue",
        "tag-cyan": "surface-tag-cyan text-tag-cyan",
        "tag-gray": "surface-tag-gray text-tag-gray",
        "tag-green": "surface-tag-green text-tag-green",
        "tag-magenta": "surface-tag-magenta text-tag-magenta",
        "tag-orange": "surface-tag-orange text-tag-orange",
        "tag-purple": "surface-tag-purple text-tag-purple",
        "tag-red": "surface-tag-red text-tag-red",
        "tag-yellow": "surface-tag-yellow text-tag-yellow-foreground",
        warning: "surface-tint-warning-soft text-warning-soft-foreground",
      },
    },
  },
);

const badgeStatusIcons = {
  error: "octagon-x",
  "ghost-error": "octagon-x",
  "ghost-info": "info",
  "ghost-success": "circle-check",
  "ghost-warning": "triangle-alert",
  info: "info",
  success: "circle-check",
  warning: "triangle-alert",
} as const satisfies Record<string, IconName>;

const isStatusVariant = (variant: unknown): variant is keyof typeof badgeStatusIcons =>
  typeof variant === "string" && variant in badgeStatusIcons;

type BadgeProps = useRender.ComponentProps<"span"> & { loading?: boolean } & (
    | { variant: keyof typeof badgeStatusIcons; statusIcon: true }
    | (VariantProps<typeof badgeVariants> & { statusIcon?: false })
  );

const Badge = ({
  children,
  className,
  loading = false,
  variant = "default",
  statusIcon = false,
  render,
  "aria-busy": ariaBusy,
  ...props
}: BadgeProps) => {
  const icon = statusIcon && isStatusVariant(variant) ? badgeStatusIcons[variant] : null;

  return useRender({
    render,
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        ...skeletonBlock,
        "aria-busy": loading || ariaBusy,
        children: (
          <>
            {loading && <Spinner aria-hidden data-icon="inline-start" size="xs" />}
            {!loading && icon && <Icon name={icon} data-icon="inline-start" aria-hidden="true" />}
            {children}
          </>
        ),
        className: cn(badgeVariants({ variant }), className),
      },
      props,
    ),
    state: {
      loading,
      variant,
      slot: "badge",
    },
  });
};

export { Badge, badgeVariants };
