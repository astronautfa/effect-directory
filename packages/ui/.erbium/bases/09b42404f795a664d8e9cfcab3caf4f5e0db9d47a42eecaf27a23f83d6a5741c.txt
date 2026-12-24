import { mergeProps } from "@base-ui/react/merge-props";
import {
  TableOfContents as Toc,
  useTableOfContents,
  useTableOfContentsItem,
} from "@erbium-ui/react/table-of-contents";
import type {
  TableOfContentsEntry,
  TableOfContentsItemProps,
  TableOfContentsLinkProps,
  TableOfContentsListProps,
  TableOfContentsNavProps,
  TableOfContentsTitleProps,
  TableOfContentsTriggerProps,
} from "@erbium-ui/react/table-of-contents";
import { useMotionValue, useMotionValueEvent, useSpring } from "motion/react";
import * as React from "react";

import { useReducedMotion } from "@effect-directory/ui/hooks/use-reduced-motion";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import {
  createTooltipHandle,
  Tooltip,
  TooltipCard,
  TooltipTrigger,
} from "@effect-directory/ui/components/tooltip";
import type { TooltipHandle } from "@effect-directory/ui/components/tooltip";

/** Shares a source's entries with every view inside it. Renders nothing. */
const TableOfContentsRoot = Toc.Root;

/** Connects the links of a rail to the preview beside it. */
const PreviewContext =
  React.createContext<TooltipHandle<TableOfContentsEntry> | null>(null);

/** The navigation landmark. Holds a title and a list, or a rail and its preview. */
const TableOfContents = ({ className, ...props }: TableOfContentsNavProps) => {
  const preview = React.useMemo(
    () => createTooltipHandle<TableOfContentsEntry>(),
    []
  );

  return (
    <PreviewContext value={preview}>
      <Toc.Nav
        data-slot="table-of-contents"
        className={cn("min-w-0", className)}
        {...props}
      />
    </PreviewContext>
  );
};

const TableOfContentsTitle = ({
  className,
  ...props
}: TableOfContentsTitleProps) => (
  <Toc.Title
    data-slot="table-of-contents-title"
    className={cn(
      "px-2 py-1.5 text-caption font-medium text-foreground",
      className
    )}
    {...props}
  />
);

/** The entries as rows of text. Pass a function to render each one. */
const TableOfContentsList = ({
  className,
  ...props
}: TableOfContentsListProps) => (
  <Toc.List
    data-slot="table-of-contents-list"
    className={cn("flex min-w-0 list-none flex-col gap-joined", className)}
    {...props}
  />
);

const TableOfContentsItem = ({
  className,
  ...props
}: TableOfContentsItemProps) => (
  <Toc.Item
    data-slot="table-of-contents-item"
    className={cn("min-w-0", className)}
    {...props}
  />
);

/*
 * The rail's wave. Ticks rise around the pointer and fall off along a raised cosine, which is flat
 * at the crest and at its edge, so the wave has no seams. A tight spring keeps it on the pointer
 * and a softer one swells and settles it. It is drawn by writing one property on each tick, so
 * moving the pointer renders nothing.
 */

// How far the wave reaches from the pointer: four rows.
const WAVE_RADIUS = 40;
const POINTER_SPRING = { damping: 52, mass: 0.5, stiffness: 700 };
const STRENGTH_SPRING = { damping: 30, mass: 0.6, stiffness: 260 };

const riseAt = (distance: number) =>
  distance >= WAVE_RADIUS
    ? 0
    : (1 + Math.cos((Math.PI * distance) / WAVE_RADIUS)) / 2;

interface RailTick {
  center: number;
  element: HTMLElement;
}

const centerIn = (rail: HTMLElement, element: Element) => {
  const { height, top } = element.getBoundingClientRect();

  return top + height / 2 - rail.getBoundingClientRect().top;
};

const useRailWave = () => {
  const { entries } = useTableOfContents();
  const rail = React.useRef<HTMLOListElement>(null);
  const ticks = React.useRef<RailTick[]>([]);
  // Where keyboard focus holds the wave once the pointer leaves.
  const focused = React.useRef<number | null>(null);

  const pointer = useMotionValue(0);
  const strength = useMotionValue(0);
  const springPointer = useSpring(pointer, POINTER_SPRING);
  const springStrength = useSpring(strength, STRENGTH_SPRING);

  // Reduced motion keeps the shape of the wave and drops its movement in time.
  const reducedMotion = useReducedMotion();
  const shownPointer = reducedMotion ? pointer : springPointer;
  const shownStrength = reducedMotion ? strength : springStrength;

  const draw = () => {
    const at = shownPointer.get();
    const lift = shownStrength.get();

    // Ticks ease between their own states only while no wave is drawn.
    rail.current?.toggleAttribute("data-wave", lift > 0.001);

    for (const { center, element } of ticks.current) {
      const rise = lift * riseAt(Math.abs(center - at));
      element.style.setProperty("--tick-rise", rise.toFixed(3));
    }
  };

  useMotionValueEvent(shownPointer, "change", draw);
  useMotionValueEvent(shownStrength, "change", draw);

  const measure = () => {
    const element = rail.current;

    ticks.current = element
      ? [
          ...element.querySelectorAll<HTMLElement>(
            "[data-slot=table-of-contents-tick]"
          ),
        ].map((tick) => ({ center: centerIn(element, tick), element: tick }))
      : [];
  };

  // Entries that arrive under a raised wave join it.
  const measureEntries = React.useEffectEvent(measure);

  React.useLayoutEffect(() => {
    measureEntries();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- the entries are not read, but their ticks must be measured again when they change.
  }, [entries]);

  const raise = (at: number) => {
    // A wave that has settled starts where the pointer is, not where it last was. The rail may
    // also have been hidden or resized since it was measured.
    if (shownStrength.get() < 0.01) {
      measure();
      springPointer.jump(at);
    }

    pointer.set(at);
    strength.set(1);
  };

  const settle = () => {
    if (focused.current === null) {
      strength.set(0);
    } else {
      pointer.set(focused.current);
    }
  };

  const handlers: React.ComponentProps<"ol"> = {
    onBlur: () => {
      focused.current = null;
      settle();
    },
    onFocus: ({ currentTarget, target }) => {
      if (target.matches(":focus-visible")) {
        focused.current = centerIn(currentTarget, target);
        raise(focused.current);
      }
    },
    onPointerLeave: settle,
    onPointerMove: ({ clientY, currentTarget, pointerType }) => {
      // A finger scrolls or taps; it does not hover.
      if (pointerType !== "touch") {
        raise(clientY - currentTarget.getBoundingClientRect().top);
      }
    },
  };

  return { handlers, rail };
};

const RailContext = React.createContext(false);

/**
 * The entries as a column of ticks that rise around the pointer. Give each link a
 * `TableOfContentsTick`, and add a `TableOfContentsPreview` beside the rail to name them.
 */
const TableOfContentsRail = ({
  className,
  ...props
}: Omit<TableOfContentsListProps, "ref">) => {
  const { handlers, rail } = useRailWave();
  const { children, ...rest } = props;

  return (
    <RailContext value>
      <Toc.List
        ref={rail}
        data-slot="table-of-contents-rail"
        className={cn("flex w-9 list-none flex-col", className)}
        {...mergeProps<"ol">(handlers, rest)}
      >
        {children}
      </Toc.List>
    </RailContext>
  );
};

/** A tick's length and strength at rest, from which `--tick-rise` (0 to 1) lifts it to full. */
const restingTick = (active: boolean, level: number) => {
  if (active) {
    return "[--tick-lit:0.8] [--tick-rest:0.64]";
  }

  return level > 0
    ? "[--tick-lit:0.2] [--tick-rest:0.32]"
    : "[--tick-lit:0.2] [--tick-rest:0.5]";
};

/** One entry's line in a rail, carved like a separator. Shorter for a nested entry, longer and brighter for the current one. */
const TableOfContentsTick = ({
  className,
  ...props
}: React.ComponentProps<"span">) => {
  const { active, entry, level } = useTableOfContentsItem();

  return (
    <>
      <span
        aria-hidden="true"
        data-slot="table-of-contents-tick"
        data-active={active ? "" : undefined}
        className={cn(
          "block h-0.5 w-7 shrink-0 origin-left carve-tick transition-[--carve-lit,scale] duration-150 ease-ui-out in-data-wave:transition-none motion-reduce:transition-none rtl:origin-right",
          restingTick(active, level),
          "scale-x-[calc(var(--tick-rest)+var(--tick-rise,0)*(1-var(--tick-rest)))] [--carve-lit:calc(var(--tick-lit)+var(--tick-rise,0)*(1-var(--tick-lit)))]",
          className
        )}
        {...props}
      />
      <span className="sr-only">{entry.title}</span>
    </>
  );
};

const rowClassName =
  "block w-full min-w-0 truncate rounded-md py-1.5 pointer-coarse:py-2 ps-[calc(0.5rem+var(--table-of-contents-level)*0.75rem)] pe-2 focus-inset text-start text-control text-muted-foreground transition-colors hover:text-foreground motion-reduce:transition-none data-active:text-foreground";

const tickRowClassName =
  "flex h-2.5 w-full items-center rounded-sm focus-inset text-foreground";

const useControlClassName = () =>
  React.use(RailContext) ? tickRowClassName : rowClassName;

// Long enough for the pointer to reach the next tick, which then takes over the open card.
const PREVIEW_CLOSE_DELAY = 60;

/** In a rail, makes an entry's control open the preview. */
const PreviewTrigger = ({ children }: { children: React.ReactElement }) => {
  const inRail = React.use(RailContext);
  const preview = React.use(PreviewContext);
  const { entry } = useTableOfContentsItem();

  return inRail && preview ? (
    <TooltipTrigger
      closeDelay={PREVIEW_CLOSE_DELAY}
      closeOnClick={false}
      delay={0}
      handle={preview}
      payload={entry}
      render={children}
    />
  ) : (
    children
  );
};

/** Goes to an entry that has a URL. Shows the entry's title, or a `TableOfContentsTick` in a rail. */
const TableOfContentsLink = ({
  className,
  ...props
}: TableOfContentsLinkProps) => {
  const controlClassName = useControlClassName();

  return (
    <PreviewTrigger>
      <Toc.Link
        data-slot="table-of-contents-link"
        className={cn(controlClassName, className)}
        {...props}
      />
    </PreviewTrigger>
  );
};

/** Goes to an entry that has no URL, such as a heading in an editor. */
const TableOfContentsTrigger = ({
  className,
  ...props
}: TableOfContentsTriggerProps) => {
  const controlClassName = useControlClassName();

  return (
    <PreviewTrigger>
      <Toc.Trigger
        data-slot="table-of-contents-trigger"
        className={cn(controlClassName, className)}
        {...props}
      />
    </PreviewTrigger>
  );
};

const previewEntry = ({ description, title }: TableOfContentsEntry) => (
  <>
    <span className="line-clamp-2 text-control text-foreground">{title}</span>
    {description === undefined ? null : (
      <span className="mt-1 line-clamp-3 text-muted-foreground">
        {description}
      </span>
    )}
  </>
);

type TableOfContentsPreviewProps = Omit<
  React.ComponentProps<typeof TooltipCard>,
  "children"
> & {
  /** Renders the entry under the pointer. Shows its title and description by default. */
  children?: (entry: TableOfContentsEntry) => React.ReactNode;
};

/** A card that follows the pointer along a rail and describes the entry under it. */
const TableOfContentsPreview = ({
  children = previewEntry,
  side = "inline-end",
  ...props
}: TableOfContentsPreviewProps) => {
  const preview = React.use(PreviewContext);

  if (!preview) {
    throw new Error("TableOfContentsPreview must be inside TableOfContents.");
  }

  return (
    <Tooltip disableHoverablePopup handle={preview} trackCursorAxis="y">
      {({ payload }) => (
        <TooltipCard
          data-slot="table-of-contents-preview"
          side={side}
          {...props}
        >
          {payload === undefined ? null : children(payload)}
        </TooltipCard>
      )}
    </Tooltip>
  );
};

export {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsPreview,
  TableOfContentsRail,
  TableOfContentsRoot,
  TableOfContentsTick,
  TableOfContentsTitle,
  TableOfContentsTrigger,
};

export {
  useEntriesSource,
  useHeadingsSource,
  useTableOfContents,
  useTableOfContentsItem,
  useTableOfContentsOverlay,
} from "@erbium-ui/react/table-of-contents";

export type {
  TableOfContentsEntry,
  TableOfContentsRootProps,
  TableOfContentsSource,
} from "@erbium-ui/react/table-of-contents";
