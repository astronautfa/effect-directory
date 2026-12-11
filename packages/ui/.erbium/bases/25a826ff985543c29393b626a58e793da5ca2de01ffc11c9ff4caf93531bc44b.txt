import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import type { VariantProps } from "class-variance-authority";

import { toggleVariants } from "@effect-directory/ui/lib/classes/toggle";
import { skeletonBlock } from "@effect-directory/ui/lib/skeleton-hints";
import { cn } from "@effect-directory/ui/lib/erbium-utils";

const Toggle = ({
  className,
  variant = "default",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) => (
  <TogglePrimitive
    data-slot="toggle"
    {...skeletonBlock}
    className={cn(toggleVariants({ className, size, variant }))}
    {...props}
  />
);

export { Toggle };
