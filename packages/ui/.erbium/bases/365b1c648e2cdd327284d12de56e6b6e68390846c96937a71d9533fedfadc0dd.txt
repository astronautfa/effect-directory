import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import * as React from "react";

import { cn } from "@effect-directory/ui/lib/erbium-utils";

/*
 * Several triggers can share one card: pass them and the card the same `handle`, from
 * `createHoverCardHandle()`, and give each trigger a `payload`. The card's children may then be
 * a function of the payload of the trigger that opened it, and moving from one trigger to the
 * next moves the open card without waiting again. The handle also opens and closes the card.
 */

type HoverCardHandle<Payload = unknown> = PreviewCardPrimitive.Handle<Payload>;

type HoverCardChangeEventDetails = PreviewCardPrimitive.Root.ChangeEventDetails;

const createHoverCardHandle = <Payload,>(): HoverCardHandle<Payload> =>
  PreviewCardPrimitive.createHandle<Payload>();

/*
 * Pointer aim between shared triggers. An open card moves to whichever trigger the pointer enters,
 * so crossing a neighbouring trigger on the way into the card, such as moving diagonally from one
 * sidebar row to its card past the next row, would take the card away. A Base UI submenu avoids
 * this by blocking pointer events around it while the pointer is in its safe triangle; a preview
 * card's triggers have no such option, so the card does the same with its other triggers. They
 * stop taking the pointer while it rests on the active trigger or heads into the card: it moves
 * within the triangle from where it was a few moves ago to the card's nearest edge. As soon as
 * it turns away, they take it again, so moving along the triggers still moves the card at once.
 * Opening and closing stay Base UI's, safe polygon included.
 */

interface Point {
  x: number;
  y: number;
}

// Moves remembered to tell where the pointer is heading, and slack around the card's edge.
const AIM_HISTORY = 4;
const AIM_TOLERANCE = 8;

const cross = (origin: Point, a: Point, b: Point) =>
  (a.x - origin.x) * (b.y - origin.y) - (a.y - origin.y) * (b.x - origin.x);

const isInTriangle = (point: Point, a: Point, b: Point, c: Point) => {
  // Inside when the point is on the same side of all three edges.
  const sides = [cross(a, b, point), cross(b, c, point), cross(c, a, point)];

  return sides.every((side) => side >= 0) || sides.every((side) => side <= 0);
};

/* The two corners of the card's edge that faces `from`, widened by the tolerance. */
const nearEdgeOf = (card: DOMRect, from: Point): [Point, Point] => {
  const left = card.left - AIM_TOLERANCE;
  const right = card.right + AIM_TOLERANCE;
  const top = card.top - AIM_TOLERANCE;
  const bottom = card.bottom + AIM_TOLERANCE;

  if (from.x < card.left) {
    return [
      { x: left, y: top },
      { x: left, y: bottom },
    ];
  }

  if (from.x > card.right) {
    return [
      { x: right, y: top },
      { x: right, y: bottom },
    ];
  }

  const y = from.y < card.top ? top : bottom;

  return [
    { x: left, y },
    { x: right, y },
  ];
};

const isHeadingInto = (card: DOMRect, from: Point, to: Point) => {
  if (from.x === to.x && from.y === to.y) {
    return false;
  }

  const [a, b] = nearEdgeOf(card, from);

  return isInTriangle(to, from, a, b);
};

const pointOf = (event: MouseEvent): Point => ({
  x: event.clientX,
  y: event.clientY,
});

// The triggers of each card, so an open card can shield the others.
const triggersByHandle = new WeakMap<HoverCardHandle, Set<HTMLElement>>();

const triggersOf = (handle: HoverCardHandle) => {
  let triggers = triggersByHandle.get(handle);

  if (triggers === undefined) {
    triggers = new Set();
    triggersByHandle.set(handle, triggers);
  }

  return triggers;
};

const createTriggerShield = (handle: HoverCardHandle) => {
  let popup: HTMLElement | null = null;
  let active: Element | null = null;
  let points: Point[] = [];
  let shielded: HTMLElement[] = [];

  const lift = () => {
    for (const trigger of shielded) {
      trigger.style.removeProperty("pointer-events");
    }

    shielded = [];
  };

  const shield = () => {
    if (shielded.length > 0) {
      return;
    }

    shielded = [...triggersOf(handle)].filter((trigger) => trigger !== active);

    for (const trigger of shielded) {
      trigger.style.pointerEvents = "none";
    }
  };

  const isHeadingIntoCard = (to: Point) => {
    const [from] = points;

    return (
      popup !== null &&
      from !== undefined &&
      isHeadingInto(popup.getBoundingClientRect(), from, to)
    );
  };

  const track = (event: MouseEvent) => {
    const to = pointOf(event);

    const onActive =
      event.target instanceof Node && active?.contains(event.target) === true;

    if (onActive || isHeadingIntoCard(to)) {
      shield();
    } else {
      lift();
    }

    points = [...points, to].slice(-AIM_HISTORY);
  };

  const stop = () => {
    lift();
    active = null;
    points = [];
    document.removeEventListener("mousemove", track);
  };

  return {
    /* Follows the card as Base UI opens it, moves it to another trigger or closes it. */
    follow: (open: boolean, details: HoverCardChangeEventDetails) => {
      if (!open) {
        stop();

        return;
      }

      if (details.trigger !== undefined && details.trigger !== active) {
        lift();
        active = details.trigger;
      }

      document.addEventListener("mousemove", track);
    },
    /* A callback ref for the card's popup. */
    setPopup: (element: HTMLElement | null) => {
      popup = element;
    },
    stop,
  };
};

interface HoverCardContextValue {
  handle: HoverCardHandle;
  setPopup: (element: HTMLElement | null) => void;
}

const HoverCardContext = React.createContext<HoverCardContextValue | null>(
  null
);

/**
 * A card that previews a trigger's destination. Shared between several triggers, it keeps its
 * trigger while the pointer heads into it across another one.
 */
const HoverCard = <Payload,>({
  handle,
  onOpenChange,
  ...props
}: PreviewCardPrimitive.Root.Props<Payload>) => {
  const fallbackHandle = React.useMemo(
    () => createHoverCardHandle<Payload>(),
    []
  );

  const cardHandle = handle ?? fallbackHandle;

  const shield = React.useMemo(
    () => createTriggerShield(cardHandle),
    [cardHandle]
  );

  React.useEffect(() => shield.stop, [shield]);

  const context = React.useMemo(
    () => ({ handle: cardHandle, setPopup: shield.setPopup }),
    [cardHandle, shield]
  );

  return (
    <HoverCardContext value={context}>
      <PreviewCardPrimitive.Root
        data-slot="hover-card"
        handle={cardHandle}
        onOpenChange={(open, details) => {
          onOpenChange?.(open, details);

          if (!details.isCanceled) {
            shield.follow(open, details);
          }
        }}
        {...props}
      />
    </HoverCardContext>
  );
};

const HoverCardTrigger = <Payload,>({
  ref,
  ...props
}: PreviewCardPrimitive.Trigger.Props<Payload>) => {
  const handle = props.handle ?? React.use(HoverCardContext)?.handle;
  const [element, setElement] = React.useState<HTMLElement | null>(null);

  // Registers the trigger with its card, which shields it while the pointer heads elsewhere.
  React.useEffect(() => {
    const triggers =
      handle === undefined || element === null ? null : triggersOf(handle);

    if (element !== null) {
      triggers?.add(element);
    }

    return () => {
      if (element !== null) {
        triggers?.delete(element);
      }
    };
  }, [element, handle]);

  return (
    <PreviewCardPrimitive.Trigger
      ref={useMergedRefs(ref, setElement)}
      data-slot="hover-card-trigger"
      {...props}
    />
  );
};

const HoverCardContent = ({
  className,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  anchor,
  container,
  ref,
  ...props
}: PreviewCardPrimitive.Popup.Props &
  Pick<
    PreviewCardPrimitive.Positioner.Props,
    "align" | "alignOffset" | "anchor" | "side" | "sideOffset"
  > &
  Pick<PreviewCardPrimitive.Portal.Props, "container">) => (
  <PreviewCardPrimitive.Portal
    data-slot="hover-card-portal"
    container={container}
  >
    <PreviewCardPrimitive.Positioner
      align={align}
      alignOffset={alignOffset}
      anchor={anchor}
      side={side}
      sideOffset={sideOffset}
      className="isolate z-50"
    >
      <PreviewCardPrimitive.Popup
        ref={useMergedRefs(ref, React.use(HoverCardContext)?.setPopup)}
        // Focusable, so pressing inside the card keeps focus in it: a shared card closes when
        // focus leaves any of its triggers for somewhere outside the card.
        tabIndex={-1}
        data-slot="hover-card-content"
        className={cn(
          "z-50 w-64 origin-(--transform-origin) rounded-lg surface-overlay p-panel-sm text-caption text-popover-foreground outline-hidden duration-100 separator-inset data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-start-2 data-[side=inline-start]:slide-in-from-end-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          className
        )}
        {...props}
      />
    </PreviewCardPrimitive.Positioner>
  </PreviewCardPrimitive.Portal>
);

export { createHoverCardHandle, HoverCard, HoverCardTrigger, HoverCardContent };

export type { HoverCardChangeEventDetails, HoverCardHandle };
