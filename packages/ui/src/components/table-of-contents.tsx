import * as React from "react";
import { TableOfContents as Toc, useTableOfContents } from "@erbium-ui/react/table-of-contents";
import type {
  TableOfContentsEntry,
  TableOfContentsItemProps,
  TableOfContentsLinkProps,
  TableOfContentsListProps,
  TableOfContentsNavProps,
  TableOfContentsTitleProps,
  TableOfContentsTriggerProps,
} from "@erbium-ui/react/table-of-contents";
import { cn } from "@effect-directory/ui/lib/erbium-utils";

const TableOfContents = ({ className, ...props }: TableOfContentsNavProps) => (
  <Toc.Nav data-slot="table-of-contents" className={cn("min-w-0", className)} {...props} />
);

const TableOfContentsTitle = ({ className, ...props }: TableOfContentsTitleProps) => (
  <Toc.Title
    data-slot="table-of-contents-title"
    className={cn("px-2 py-1.5 text-caption font-medium text-foreground", className)}
    {...props}
  />
);

const TableOfContentsList = ({ className, ...props }: TableOfContentsListProps) => (
  <Toc.List
    data-slot="table-of-contents-list"
    className={cn("flex min-w-0 list-none flex-col gap-0.5", className)}
    {...props}
  />
);

interface StyledItemProps extends TableOfContentsItemProps {
  /** Visual indentation, with zero at the top level. */
  indent?: number;
}

const TableOfContentsItem = ({ className, indent = 0, style, ...props }: StyledItemProps) => (
  <Toc.Item
    data-slot="table-of-contents-item"
    className={cn("min-w-0", className)}
    style={{ paddingInlineStart: `${Math.max(0, indent) * 0.75}rem`, ...style }}
    {...props}
  />
);

const getBaseDepth = (items: readonly TableOfContentsEntry[]) => {
  let base = 6;

  for (const item of items) {
    base = Math.min(base, item.depth ?? 1);
  }

  return base;
};

const rowClassName =
  "block w-full min-w-0 truncate rounded-md px-2 py-1.5 text-start text-control text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none data-active:font-selected data-active:text-foreground";

const TableOfContentsLink = ({ className, ...props }: TableOfContentsLinkProps) => (
  <Toc.Link data-slot="table-of-contents-link" className={cn(rowClassName, className)} {...props} />
);

const TableOfContentsTrigger = ({ className, ...props }: TableOfContentsTriggerProps) => (
  <Toc.Trigger
    data-slot="table-of-contents-trigger"
    className={cn(rowClassName, className)}
    {...props}
  />
);

const TableOfContentsRail = ({ className, ...props }: React.ComponentProps<"span">) => {
  const { activeId, items } = useTableOfContents();
  const activeIndex = items.findIndex((item) => item.id === activeId);
  const base = getBaseDepth(items);
  const tickCount = 18;
  const start = Math.max(0, Math.min(activeIndex - 8, items.length - tickCount));

  return (
    <span
      {...props}
      data-slot="table-of-contents-rail"
      aria-hidden="true"
      className={cn("flex w-full flex-col items-start gap-1.5 py-1", className)}
    >
      {items.slice(start, start + tickCount).map(({ depth, id }, index) => {
        const emphasis =
          activeIndex === -1 ? 0 : Math.max(0, 1 - Math.abs(start + index - activeIndex) / 4);

        const nested = (depth ?? base) > base;

        return (
          <span
            key={id}
            data-slot="table-of-contents-tick"
            data-current={id === activeId ? "" : undefined}
            className="h-0.5 w-full shrink-0 origin-left rounded-full bg-current transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none rtl:origin-right"
            style={{
              opacity: 0.25 + emphasis * 0.65,
              scale: `${(nested ? 0.28 : 0.38) + emphasis * 0.6} 1`,
            }}
          />
        );
      })}
    </span>
  );
};

const TableOfContentsRoot = Toc.Root;

export {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsRail,
  TableOfContentsRoot,
  TableOfContentsTitle,
  TableOfContentsTrigger,
};

export { useTableOfContents, useTableOfContentsHeadings } from "@erbium-ui/react/table-of-contents";

export type {
  TableOfContentsEntry,
  TableOfContentsRootProps,
} from "@erbium-ui/react/table-of-contents";
