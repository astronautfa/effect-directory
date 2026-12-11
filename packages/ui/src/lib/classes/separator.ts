import { cva } from "class-variance-authority";

const separatorVariants = cva(
  "shrink-0 data-horizontal:w-auto data-horizontal:self-stretch data-horizontal:justify-self-stretch",
  {
    variants: {
      labeled: {
        false:
          "data-horizontal:h-0.5 data-vertical:w-0.5 data-vertical:self-stretch",
        true: "flex items-center gap-related text-muted-foreground data-vertical:h-full data-vertical:flex-col",
      },
    },
  }
);

export { separatorVariants };
