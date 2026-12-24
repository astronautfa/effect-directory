import { ScrollArea as ScrollAreaPrimitive } from "@base-ui/react/scroll-area";
import { cva } from "class-variance-authority";
import * as React from "react";

import { cn } from "@effect-directory/ui/lib/erbium-utils";

type ScrollAreaFade = "vertical" | "horizontal" | false;

type ScrollAreaOrientation = "vertical" | "horizontal" | "both";

type ScrollBarSize = "thin" | "default";

type ScrollBarVisibility = "always" | "hover" | "scroll";

type ScrollAreaProps = ScrollAreaPrimitive.Root.Props & {
  /** Adds a scroll-aware fade at the edges of the selected axis. */
  fade?: ScrollAreaFade;
  /**
   * Which axes get a custom scrollbar. Defaults to vertical so popups that clip
   * horizontal overflow (`overflow-x-hidden!`) don't show a dead horizontal bar;
   * opt into `horizontal` or `both` for content that genuinely scrolls sideways.
   */
  orientation?: ScrollAreaOrientation;
  /** Controls the visual size of the custom scrollbar. */
  scrollbar?: ScrollBarSize | "none";
  /**
   * Controls when the custom scrollbar is visible. Defaults to `scroll`, which matches overlay
   * scrollbars: the bar shows while the area scrolls or the pointer rests on it, then fades out.
   */
  scrollbarVisibility?: ScrollBarVisibility;
  /**
   * Names the viewport, the element that scrolls, for Router's scroll restoration. Router
   * otherwise finds it by its place in the page, which shifts as layouts change and can match
   * another page's scroller.
   */
  scrollRestorationId?: string;
  viewportClassName?: string;
  viewportRole?: React.AriaRole;
  viewportRender?: ScrollAreaPrimitive.Viewport.Props["render"];
  contentClassName?: string;
  contentRef?: React.Ref<HTMLDivElement>;
  scrollbarClassName?: string;
  thumbClassName?: string;
};

/**
 * Keeps an item scrolled into view clear of the vertical fade edges, matching the title and group
 * padding above a selected row.
 */
const scrollFadePaddingClassName = "scroll-py-10";

const scrollAreaViewportVariants = cva(
  "size-full rounded-[inherit] focus-inset transition-field outline-none",
  {
    variants: {
      fade: {
        horizontal: "data-has-overflow-x:scroll-fade-x",
        none: "",
        vertical: "data-has-overflow-y:scroll-fade-y",
      },
    },
  }
);

const scrollBarThumbVariants = cva(
  "relative rounded-full bg-scrollbar-thumb transition-[background-color,transform] duration-200 hover:bg-scrollbar-thumb-hover active:bg-scrollbar-thumb-active data-scrolling:bg-scrollbar-thumb-scrolling forced-colors:bg-[ButtonText]",
  {
    compoundVariants: [
      {
        className: "w-scrollbar-thumb-default",
        orientation: "vertical",
        size: "default",
      },
      {
        className: "h-scrollbar-thumb-default",
        orientation: "horizontal",
        size: "default",
      },
    ],
    variants: {
      orientation: {
        horizontal: "my-auto h-scrollbar-thumb",
        vertical: "mx-auto w-scrollbar-thumb",
      },
      size: {
        default: "",
        thin: "",
      },
    },
  }
);

const ScrollAreaViewport = ({
  className,
  ...props
}: ScrollAreaPrimitive.Viewport.Props) => (
  <ScrollAreaPrimitive.Viewport
    data-slot="scroll-area-viewport"
    className={cn("size-full", className)}
    {...props}
  />
);

const ScrollAreaContent = ({
  className,
  ...props
}: ScrollAreaPrimitive.Content.Props) => (
  <ScrollAreaPrimitive.Content
    data-slot="scroll-area-content"
    className={cn("min-w-full", className)}
    {...props}
  />
);

const ScrollBar = ({
  className,
  orientation = "vertical",
  size = "thin",
  visibility = "scroll",
  thumbClassName,
  ...props
}: ScrollAreaPrimitive.Scrollbar.Props & {
  size?: ScrollBarSize;
  visibility?: ScrollBarVisibility;
  thumbClassName?: string;
}) => (
  <ScrollAreaPrimitive.Scrollbar
    data-slot="scroll-area-scrollbar"
    data-orientation={orientation}
    data-size={size}
    data-visibility={visibility}
    orientation={orientation}
    className={cn(
      "flex touch-none transition-opacity duration-200 select-none data-[orientation=horizontal]:h-scrollbar-track data-[orientation=horizontal]:flex-col data-[orientation=vertical]:h-full data-[orientation=vertical]:w-scrollbar-track",
      "data-[visibility=hover]:opacity-0 data-[visibility=hover]:data-hovering:opacity-100 data-[visibility=scroll]:opacity-0 data-[visibility=scroll]:hover:opacity-100 data-[visibility=scroll]:data-scrolling:opacity-100",
      "data-[size=default]:data-[orientation=horizontal]:h-scrollbar-track-default data-[size=default]:data-[orientation=vertical]:w-scrollbar-track-default",
      className
    )}
    {...props}
  >
    <ScrollAreaPrimitive.Thumb
      data-slot="scroll-area-thumb"
      className={cn(
        scrollBarThumbVariants({ className: thumbClassName, orientation, size })
      )}
    />
  </ScrollAreaPrimitive.Scrollbar>
);

/*
 * Base UI gives the content `min-width: fit-content` so it can scroll sideways. An area that
 * scrolls only vertically keeps its content as wide as the viewport instead; otherwise a long
 * row widens the content past the viewport, which clips it, and the row never truncates.
 */
const verticalContentStyle: React.CSSProperties = { minWidth: "100%" };

const ScrollArea = ({
  className,
  children,
  fade = "vertical",
  orientation = "vertical",
  scrollbar = "thin",
  scrollbarVisibility = "scroll",
  scrollRestorationId,
  viewportClassName,
  viewportRole,
  viewportRender,
  contentClassName,
  contentRef,
  scrollbarClassName,
  thumbClassName,
  ...props
}: ScrollAreaProps) => {
  const showScrollbar = scrollbar !== "none";

  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      data-scrollbar-size={scrollbar}
      data-scrollbar-visibility={scrollbarVisibility}
      className={cn("group/scroll-area relative", className)}
      {...props}
    >
      <ScrollAreaViewport
        data-slot="scroll-area-viewport"
        data-scroll-restoration-id={scrollRestorationId}
        role={viewportRole}
        render={viewportRender}
        className={scrollAreaViewportVariants({
          className: viewportClassName,
          fade: fade === undefined || fade === false ? "none" : fade,
        })}
      >
        <ScrollAreaContent
          ref={contentRef}
          className={contentClassName}
          style={orientation === "vertical" ? verticalContentStyle : undefined}
        >
          {children}
        </ScrollAreaContent>
      </ScrollAreaViewport>
      {showScrollbar &&
        (orientation === "both"
          ? (["vertical", "horizontal"] as const)
          : [orientation]
        ).map((axis) => (
          <ScrollBar
            key={axis}
            orientation={axis}
            size={scrollbar}
            visibility={scrollbarVisibility}
            className={scrollbarClassName}
            thumbClassName={thumbClassName}
          />
        ))}
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
};

export {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaViewport,
  ScrollBar,
  scrollFadePaddingClassName,
};

export type {
  ScrollAreaFade,
  ScrollAreaOrientation,
  ScrollBarSize,
  ScrollBarVisibility,
};
