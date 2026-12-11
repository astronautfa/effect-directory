import { Separator as SeparatorPrimitive } from "@base-ui/react/separator";

import { separatorVariants } from "@effect-directory/ui/lib/classes/separator";
import { skeletonKnown } from "@effect-directory/ui/lib/skeleton-hints";
import { cn } from "@effect-directory/ui/lib/erbium-utils";

type SeparatorProps = SeparatorPrimitive.Props & {
  /**
   * How the rule meets its ends: `full` runs solid to the edges of the surface
   * it divides, `inset` fades out before them. Omit it to follow the container:
   * full on a surface, inset on the canvas and in padded content. Labeled
   * separators are always inset.
   */
  variant?: "full" | "inset";
};

const Separator = ({
  children,
  className,
  orientation = "horizontal",
  variant,
  ...props
}: SeparatorProps) => {
  const labeled =
    children !== null &&
    children !== undefined &&
    children !== false &&
    children !== "";

  return (
    <SeparatorPrimitive
      // A loading skeleton draws the rule as itself, with its faded ends, not as a solid bar.
      {...skeletonKnown}
      data-slot="separator"
      data-variant={labeled ? "inset" : variant}
      data-labeled={labeled ? "" : undefined}
      orientation={orientation}
      role={labeled ? "none" : "separator"}
      className={cn(separatorVariants({ className, labeled }))}
      {...props}
      data-separator=""
    >
      {children}
    </SeparatorPrimitive>
  );
};

export { Separator };

export type { SeparatorProps };
