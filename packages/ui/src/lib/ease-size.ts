import { differs, isRtl, marginsOf } from "@effect-directory/ui/lib/layout-geometry";
import type { Size } from "@effect-directory/ui/lib/layout-geometry";
import { readMotion } from "@effect-directory/ui/lib/motion";

/*
 * Eases the room one element takes from one size to another. The caller says both sizes, measured
 * around the change that made them; nothing here watches the page or remembers a size.
 *
 * Ease the element that changed, never one around it. What an element grew by is clipped at its end
 * until there is room, so an element with something else at its end, such as a form with its
 * buttons, would hide that instead.
 */

interface EaseSizeOptions {
  from: Size;
  to: Size;
  /** The curve. @default `ease-ui-move` */
  easing?: string;
  /** The inline edge that moves, which holds a change in width. @default "end" */
  edge?: "end" | "start";
  /** How far past its room the element still shows, for the rings and shadows of its children. */
  slack?: number;
  /** Also clips to the room while shrinking, for a surface that what leaves must stay within. */
  clipsShrinking?: boolean;
}

const running = new WeakMap<Element, Animation>();

const noSize: Size = { height: 0, width: 0 };

/** What clips the element to its room, where it has less than its size. */
const clipOf = (
  element: Element,
  by: Size,
  {
    clipsShrinking,
    edge,
    slack,
  }: Required<Omit<EaseSizeOptions, "from" | "to" | "easing">>
): [start: string, end: string] | undefined => {
  const block = clipsShrinking ? by.height : Math.max(0, by.height);
  // A list growing at its end slides its children within that edge, so only the start is clipped.
  const inline = edge === "start" ? Math.max(0, by.width) : 0;

  if (block === 0 && inline === 0) {
    return undefined;
  }

  const atLeft = (edge === "start") !== isRtl(element);
  // The other edges stay open, for focus rings, halos and shadows.
  const open = "-100vmax";

  const clip = (height: number, width: number) => {
    const bottom = block === 0 ? open : `${height - slack}px`;
    const side = inline === 0 ? open : `${width - slack}px`;

    return `inset(${open} ${atLeft ? open : side} ${bottom} ${atLeft ? side : open})`;
  };

  return [clip(block, inline), clip(0, 0)];
};

/**
 * Eases the element's room between two sizes, and returns the animation, or `null` when they are
 * the same. The element takes its new size at once, so nothing inside it is squeezed or stretched.
 * A margin past its own holds the old size for what is around it, then lets go.
 */
const easeSize = (
  element: HTMLElement,
  {
    clipsShrinking = false,
    easing = readMotion().ease.move,
    edge = "end",
    from,
    slack = 0,
    to,
  }: EaseSizeOptions
) => {
  const by = {
    height: to.height - from.height,
    width: to.width - from.width,
  };

  if (!differs(by.height, 0) && !differs(by.width, 0)) {
    return null;
  }

  const own = marginsOf(element);
  const side = edge === "start" ? "marginInlineStart" : "marginInlineEnd";
  const inline = edge === "start" ? own.inlineStart : own.inlineEnd;

  const held: Keyframe = {
    marginBlockEnd: `${own.blockEnd - by.height}px`,
    [side]: `${inline - by.width}px`,
  };

  const released: Keyframe = {
    marginBlockEnd: `${own.blockEnd}px`,
    [side]: `${inline}px`,
  };

  const clip = clipOf(element, by, { clipsShrinking, edge, slack });

  if (clip) {
    const [start, end] = clip;
    held.clipPath = start;
    released.clipPath = end;
  }

  // One animation moves both. A margin animates with layout and a clip may not, so on their own a
  // busy frame would leave the margin behind and show what there is no room for yet.
  // oxlint-disable-next-line react-doctor/no-layout-property-animation -- the space around the element is what changes; a transform would not move the content around it.
  const animation = element.animate([held, released], {
    duration: readMotion().duration.slow,
    easing,
  });

  running.set(element, animation);

  return animation;
};

/**
 * Stops easing the element, and returns how much more room than its size it still held, so the next
 * change continues from there instead of jumping.
 */
const stopEasingSize = (element: Element): Size => {
  const animation = running.get(element);

  if (!animation) {
    return noSize;
  }

  const held = marginsOf(element);
  animation.cancel();
  running.delete(element);
  const own = marginsOf(element);

  return {
    height: held.blockEnd - own.blockEnd,
    width: held.inlineEnd - own.inlineEnd + held.inlineStart - own.inlineStart,
  };
};

export { easeSize, stopEasingSize };

export type { EaseSizeOptions };
