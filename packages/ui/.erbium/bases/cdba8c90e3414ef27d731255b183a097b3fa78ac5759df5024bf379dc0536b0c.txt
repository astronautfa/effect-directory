import { easeSize, stopEasingSize } from "@effect-directory/ui/lib/ease-size";
import { lastInput, listenForInput } from "@effect-directory/ui/lib/last-input";
import type { InputKind } from "@effect-directory/ui/lib/last-input";
import {
  differs,
  isOnScreen,
  isRtl,
  keepsInlineEnd,
  placesIn,
  sizeOf,
  translateOf,
} from "@effect-directory/ui/lib/layout-geometry";
import type { Place, Point, Size } from "@effect-directory/ui/lib/layout-geometry";
import { isReduced, isStill, readMotion } from "@effect-directory/ui/lib/motion";
import type { Motion } from "@effect-directory/ui/lib/motion";
import {
  listenForScroll,
  pauseSnapping,
  rememberScroll,
  restoreScroll,
} from "@effect-directory/ui/lib/scroll-hold";

/*
 * Animates an element's own children as they are added and removed, with the motion tokens, so
 * every list in the design system moves the same way. An added child fades in where it lands, a
 * removed one fades out where it was, the others slide to their new places, and the element's room
 * eases with them. Each export is a style of the same engine, used as a ref: `ref={animateItems}`.
 *
 * - `animateItems` is for rows.
 * - `popItems` scales them in and out too, for chips and attachments.
 * - `foldItems` folds a removed child of a row down to nothing as the others close in behind it,
 *   for tabs. An added one shows at once: a new tab is already the selected one, and hiding it even
 *   briefly reads as a blink.
 * - `swapItems` is for content that takes another's place in one surface. The two cross over while
 *   the size eases, all on one curve, so the surface is never empty and never ahead of what it shows.
 *
 * Only children coming and going animate. Anything else, such as a row taking another line, lands
 * at once, and so does a change made before the element is first laid out. A change made by typing,
 * such as filtering a list, lands at once too, since keys repeat all day. Under reduced motion
 * nothing moves and added children only fade in.
 *
 * A removed child is put back where it was, out of flow, inert and hidden from assistive tech, only
 * while it leaves; the technique comes from FormKit's AutoAnimate (MIT). Lists of table rows and
 * virtualized lists position their children themselves, so leave those unanimated.
 */

type Child = HTMLElement | SVGElement;

/** One way for children to come and go. */
interface ItemStyle {
  /** How an added child shows, or `null` to show it at once. */
  enter: {
    /** What it grows from: never nothing, so it reads as the same thing arriving. */
    scale: string;
    /** Whether it waits for the others to make most of its room, each a little after the last. */
    waits: boolean;
  } | null;
  /** How a removed child leaves. Faster than it entered: the system answers, nobody waits on it. */
  leave: "fade" | "fold";
  leaveTime: keyof Motion["duration"];
  /** The curve of what stays and of the element's size, so a child never slides past its edge. */
  curve: keyof Motion["ease"];
  /** The inputs whose changes land at once. */
  landsAfter: readonly InputKind[];
  /** Whether what stays slides to its new place. */
  slides: boolean;
  /** Whether children stack, so one that grew takes that room itself. */
  stacks: boolean;
  /** Whether the element's edge is a surface's, which nothing may hang out of. */
  bounded: boolean;
}

const rows: ItemStyle = {
  bounded: false,
  curve: "move",
  enter: { scale: "0.98", waits: true },
  landsAfter: ["typing"],
  leave: "fade",
  leaveTime: "fast",
  slides: true,
  stacks: true,
};

const pop: ItemStyle = {
  ...rows,
  enter: { scale: "0.95", waits: true },
  // Enter adds chip after chip; rows arrive one at a time.
  landsAfter: ["typing", "press"],
  stacks: false,
};

const fold: ItemStyle = {
  ...rows,
  // A fold starts fast, and what follows it keeps to its curve, or a gap would open between them.
  curve: "out",
  enter: null,
  leave: "fold",
  leaveTime: "slow",
  stacks: false,
};

const swap: ItemStyle = {
  bounded: true,
  curve: "drawer",
  // Whole panels keep their size, so an animated element inside one measures itself right.
  enter: { scale: "1", waits: false },
  // Never what typing asked for, even when a key such as Escape answered it.
  landsAfter: [],
  leave: "fade",
  leaveTime: "slow",
  // What stays only waits its turn, hidden, and has no place to come from.
  slides: false,
  stacks: false,
};

// How far past its room a growing list still shows, for the rings and shadows of its children. No
// more than the smallest gap, `--space-tight`, so it never reaches what comes after the list.
const listSlack = 4;

// Children added together enter one after another, each a little sooner after the last, and all
// within 150ms: 0, 30, 54, 73, 88ms and on.
const staggerOf = (index: number) => 150 * (1 - 0.8 ** index);

// From nothing to the child's own opacity, which a disabled row has less of. A lone keyframe is
// where an animation ends unless it says it is the start, and the child would fade out, then pop
// back.
const arriving = (from: Keyframe = {}): Keyframe[] => [
  { ...from, offset: 0, opacity: 0 },
];

const isChild = (node: Node): node is Child =>
  node instanceof HTMLElement || node instanceof SVGElement;

/** Children put back only while they leave. They are never one of the element's own again. */
const leaving = new WeakSet<Node>();

/** What one round of changes did to the element's children. */
interface Changes {
  added: Child[];
  /** Each removed child, with the node it stood before. */
  removed: { child: Child; next: Node | null }[];
}

const changesIn = (
  element: HTMLElement,
  records: MutationRecord[]
): Changes => {
  const added = new Set<Child>();
  const removed = new Map<Child, Node | null>();

  // A node moved within the element is removed and added again; it stays.
  for (const record of records) {
    for (const node of record.addedNodes) {
      if (isChild(node) && !leaving.has(node) && node.parentNode === element) {
        added.add(node);
      }
    }

    for (const node of record.removedNodes) {
      if (isChild(node) && !leaving.has(node) && node.parentNode !== element) {
        removed.set(node, record.nextSibling);
      }
    }
  }

  return {
    added: [...added],
    removed: [...removed].map(([child, next]) => ({ child, next })),
  };
};

/**
 * Moves the places a stack's children start from down by what the ones above them grew, and
 * returns how much they grew in all. That room is theirs at once: easing it would clip the end of
 * the list and slide the rows after it out from under them.
 */
const landGrowth = (before: Map<Child, Place>, next: Map<Child, Place>) => {
  let grown = 0;

  for (const [child, place] of before) {
    const now = next.get(child);

    before.set(child, { ...place, y: place.y + grown });

    // One shown or hidden as a whole came or went; it did not grow.
    if (now && now.height > 0 && place.height > 0) {
      grown += now.height - place.height;
    }
  }

  return grown;
};

/** The part of `change` that `own` accounts for: never more than it, nor against it. */
const shareOf = (change: number, own: number) =>
  Math.min(Math.max(own, Math.min(change, 0)), Math.max(change, 0));

/** Animates the children of one element. */
class ItemsAnimator {
  readonly element: HTMLElement;
  readonly style: ItemStyle;
  // Where everything settled last. Nothing is known until the first measurement, which the resize
  // observer delivers before the first paint; a change before it lands as it is.
  settled: { places: Map<Child, Place>; size: Size } | null = null;
  resizing: Animation | null = null;
  // Whether the last change in width moved the left edge and left the right one where it was.
  keepsRight = false;
  readonly sliding = new Map<Element, Animation>();
  readonly entering = new Map<Element, Animation>();
  readonly exits = new Set<Animation>();
  readonly resizes: ResizeObserver;
  readonly mutations: MutationObserver;
  resumeSnapping: (() => void) | null = null;

  constructor(element: HTMLElement, style: ItemStyle) {
    this.element = element;
    this.style = style;
    this.resizes = new ResizeObserver(() => {
      this.settle();
    });
    this.mutations = new MutationObserver((records) => {
      this.change(changesIn(element, records));
    });

    listenForInput();
    listenForScroll();
    this.resizes.observe(element);

    for (const child of this.children()) {
      this.resizes.observe(child);
    }

    this.mutations.observe(element, { childList: true });
  }

  stop() {
    this.resizes.disconnect();
    this.mutations.disconnect();
    this.letSnap();
    this.resizing?.cancel();

    for (const animation of [
      ...this.sliding.values(),
      ...this.entering.values(),
    ]) {
      animation.cancel();
    }

    for (const animation of this.exits) {
      animation.finish();
    }
  }

  children() {
    return [...this.element.children].filter(
      (child): child is Child => isChild(child) && !leaving.has(child)
    );
  }

  isMoving() {
    return (
      this.resizing !== null || this.sliding.size > 0 || this.entering.size > 0
    );
  }

  // Remembers where everything is, so the next change knows where it started. Runs only while
  // nothing moves: an animation draws things away from where layout put them.
  settle() {
    if (this.isMoving()) {
      return;
    }

    this.letSnap();
    this.settled = {
      places: placesIn(this.element, this.children()),
      size: sizeOf(this.element),
    };
    rememberScroll(this.element);
  }

  letSnap() {
    this.resumeSnapping?.();
    this.resumeSnapping = null;
  }

  // DOM changes are delivered after they land but before they are painted.
  change({ added, removed }: Changes) {
    if (added.length === 0 && removed.length === 0) {
      return;
    }

    for (const { child } of removed) {
      this.resizes.unobserve(child);
    }

    for (const child of added) {
      this.resizes.observe(child);
    }

    const { settled } = this;
    const input = lastInput();

    if (
      settled === null ||
      isStill(this.element) ||
      (input !== undefined && this.style.landsAfter.includes(input))
    ) {
      this.land();
    } else if (isReduced(this.element)) {
      this.land();
      this.fadeIn(added);
    } else {
      this.move(settled, removed);
    }
  }

  // Lands everything now. The finish events come a frame later, and in a hidden tab not at all, so
  // it measures without them; otherwise the next change would start from an old size.
  land() {
    const animations = [
      ...(this.resizing ? [this.resizing] : []),
      ...this.sliding.values(),
      ...this.entering.values(),
    ];

    this.resizing = null;
    this.sliding.clear();
    this.entering.clear();

    for (const animation of animations) {
      animation.finish();
    }

    this.settle();
  }

  // Nothing moves, but the change is still seen.
  fadeIn(added: Child[]) {
    if (this.style.enter === null) {
      return;
    }

    const { duration, ease } = readMotion();

    for (const child of added) {
      child.animate(arriving(), { duration: duration.fast, easing: ease.out });
    }
  }

  move(
    settled: { places: Map<Child, Place>; size: Size },
    removed: Changes["removed"]
  ) {
    const { element, style } = this;

    this.resumeSnapping ??= pauseSnapping(element);

    // An interrupted change continues from where it was drawn.
    const offsets = this.stopSliding();
    const held = stopEasingSize(element);
    this.resizing = null;

    const to = sizeOf(element);
    const next = placesIn(element, this.children());
    const before = new Map(settled.places);
    const grown = style.stacks ? landGrowth(before, next) : 0;

    const from = {
      height:
        settled.size.height +
        held.height +
        shareOf(to.height - settled.size.height, grown),
      width: settled.size.width + held.width,
    };

    const atStart = keepsInlineEnd(element, from.width - to.width);

    // Places count from the left, so where the right edge stays put, they shift with the width.
    this.keepsRight = atStart !== isRtl(element);

    if (this.keepsRight) {
      const shift = to.width - settled.size.width;

      for (const [child, place] of before) {
        before.set(child, { ...place, x: place.x + shift });
      }
    }

    this.resizing = easeSize(element, {
      clipsShrinking: style.bounded,
      easing: readMotion().ease[style.curve],
      edge: atStart ? "start" : "end",
      slack: style.bounded ? 0 : listSlack,
      from,
      to,
    });

    if (this.resizing) {
      // The old size is back for now, so a scroll the change clamped or anchoring moved can go back
      // too, and then follows the size as it eases.
      restoreScroll(element);
      this.track(this.resizing, (animation) => {
        if (this.resizing === animation) {
          this.resizing = null;
        }
      });
    }

    for (const { child, next: sibling } of removed) {
      const place = before.get(child);

      if (place) {
        this.leave(child, place, sibling);
      }
    }

    this.arrange(before, next, offsets);
    this.settled = { places: next, size: to };

    if (!this.isMoving()) {
      this.letSnap();
    }
  }

  // Stops what is sliding, and returns how far each child was from its place.
  stopSliding() {
    const drawn = [...this.sliding].map(
      ([child, animation]) => [child, animation, translateOf(child)] as const
    );

    this.sliding.clear();

    return new Map(
      drawn.map(([child, animation, { x, y }]) => {
        animation.cancel();
        // What is left is the child's own translate, if it has one.
        const own = translateOf(child);

        return [child, { x: x - own.x, y: y - own.y }] as const;
      })
    );
  }

  // Slides what stays to its place, and brings in what is new.
  arrange(
    before: Map<Child, Place>,
    next: Map<Child, Place>,
    offsets: Map<Element, Point>
  ) {
    let entered = 0;

    for (const [child, place] of next) {
      const start = before.get(child);

      if (start) {
        const offset = offsets.get(child) ?? { x: 0, y: 0 };

        this.slide(child, place, {
          x: start.x + offset.x - place.x,
          y: start.y + offset.y - place.y,
        });
      } else if (this.enter(child, place, staggerOf(entered))) {
        entered += 1;
      }
    }
  }

  slide(child: Child, place: Place, by: Point) {
    if (!this.style.slides || (!differs(by.x, 0) && !differs(by.y, 0))) {
      return;
    }

    const from = { ...place, x: place.x + by.x, y: place.y + by.y };

    if (!isOnScreen(this.element, place) && !isOnScreen(this.element, from)) {
      return;
    }

    const { duration, ease } = readMotion();

    const animation = child.animate(
      [{ translate: `${by.x}px ${by.y}px` }, { translate: "0px 0px" }],
      {
        composite: "add",
        duration: duration.slow,
        easing: ease[this.style.curve],
      }
    );

    this.sliding.set(child, animation);
    this.track(animation, () => {
      if (this.sliding.get(child) === animation) {
        this.sliding.delete(child);
      }
    });
  }

  enter(child: Child, place: Place, stagger: number) {
    const { curve, enter } = this.style;

    if (
      enter === null ||
      place.width === 0 ||
      place.height === 0 ||
      !isOnScreen(this.element, place)
    ) {
      return false;
    }

    const { duration, ease } = readMotion();
    // Half the move: the children it lands among have mostly made room by then.
    const wait = enter.waits ? duration.slow / 2 : 0;

    const animation = child.animate(arriving({ scale: enter.scale }), {
      delay: enter.waits ? wait + stagger : 0,
      duration: duration.slow - wait,
      easing: enter.waits ? ease.out : ease[curve],
      fill: "backwards",
    });

    this.entering.set(child, animation);
    this.track(animation, () => {
      if (this.entering.get(child) === animation) {
        this.entering.delete(child);
      }
    });

    return true;
  }

  // Puts a removed child back where it was, out of flow, while it leaves.
  leave(child: Child, place: Place, next: Node | null) {
    const entry = this.entering.get(child);
    this.entering.delete(child);

    if (!isOnScreen(this.element, place)) {
      entry?.cancel();

      return;
    }

    const { element } = this;

    // It stays marked: nothing puts a removed node back.
    leaving.add(child);
    child.setAttribute("aria-hidden", "true");
    child.setAttribute("inert", "");
    Object.assign(child.style, {
      boxSizing: "border-box",
      height: `${place.height}px`,
      left: "0px",
      margin: "0px",
      pointerEvents: "none",
      scrollSnapAlign: "none",
      position: "absolute",
      top: "0px",
      width: `${place.width}px`,
    });

    // Not `before` and `append`: Cloudflare's Workers types declare those on `Element` without
    // nodes, so this file would not type-check in a project that loads them.
    // oxlint-disable-next-line unicorn/prefer-modern-dom-apis, unicorn/prefer-dom-node-append -- see above.
    element.insertBefore(child, next?.parentNode === element ? next : null);

    // It leaves from the opacity it was drawn at, even partway through entering.
    const { opacity } = getComputedStyle(child);
    entry?.cancel();
    this.pin(child, place);

    const animation =
      this.style.leave === "fold"
        ? this.fold(child, place, opacity)
        : this.fade(child, opacity);

    this.exits.add(animation);
    animation.addEventListener("finish", () => {
      this.exits.delete(animation);
      child.remove();
    });
  }

  // Wherever the leaving child's containing block is, moves it by what it is off by.
  pin(child: Child, place: Place) {
    const at = () => placesIn(this.element, [child]).get(child) ?? place;
    const { x, y } = at();

    // From the edge that stays put, so another change in width meanwhile does not carry it along.
    if (this.keepsRight) {
      child.style.left = "auto";
      child.style.right = "0px";
      child.style.right = `${at().x - place.x}px`;
    } else {
      child.style.left = `${place.x - x}px`;
    }

    child.style.top = `${place.y - y}px`;
  }

  fade(child: Child, opacity: string) {
    const { duration, ease } = readMotion();
    const { curve, enter, leaveTime } = this.style;

    return child.animate(
      [
        { opacity, scale: "1" },
        { opacity: 0, scale: enter?.scale ?? "1" },
      ],
      {
        duration: duration[leaveTime],
        easing: enter?.waits === false ? ease[curve] : ease.out,
        fill: "forwards",
      }
    );
  }

  // Narrows a leaving child to nothing towards its start edge, blurring as it goes.
  fold(child: Child, { width }: Place, opacity: string) {
    const { duration, ease } = readMotion();
    const { curve, leaveTime } = this.style;
    const rtl = isRtl(this.element);

    // A minimum width or the content would hold it open.
    child.style.minWidth = "0px";
    child.style.overflow = "hidden";
    child.style.transformOrigin = rtl ? "bottom right" : "bottom left";

    // It narrows towards the edge it is placed from, so towards the other one it also moves over.
    const towards = rtl ? width : -width;
    const over = this.keepsRight === rtl ? 0 : towards;

    return child.animate(
      [
        {
          opacity,
          filter: "blur(0px)",
          scale: "1",
          translate: "0px 0px",
          width: `${width}px`,
        },
        {
          filter: "blur(2px)",
          opacity: 0,
          paddingInline: "0px",
          scale: "0.9",
          translate: `${over}px 0px`,
          width: "0px",
        },
      ],
      {
        duration: duration[leaveTime],
        easing: ease[curve],
        fill: "forwards",
      }
    );
  }

  track(animation: Animation, done: (animation: Animation) => void) {
    animation.addEventListener("finish", () => {
      done(animation);
      this.settle();
    });
  }
}

const animators = new WeakMap<
  HTMLElement,
  { animator: ItemsAnimator; users: number }
>();

const attach = (element: HTMLElement, style: ItemStyle) => {
  const current = animators.get(element) ?? {
    animator: new ItemsAnimator(element, style),
    users: 0,
  };

  animators.set(element, current);
  current.users += 1;

  return () => {
    current.users -= 1;

    // Components that merge refs can detach and attach this again in the commit that changed the
    // content. Stopping after that commit's changes are delivered keeps one animator, which still
    // knows where everything was before them, so the change animates.
    queueMicrotask(() => {
      if (current.users === 0 && animators.get(element) === current) {
        current.animator.stop();
        animators.delete(element);
      }
    });
  };
};

const refFor = (style: ItemStyle) => (element: HTMLElement | null) =>
  element ? attach(element, style) : undefined;

/** Fades rows in and out as they are added and removed, while the others slide into place. */
const animateItems = refFor(rows);

/** Scales chips and attachments in and out as they are added and removed. */
const popItems = refFor(pop);

/** Folds a removed tab away as the others close in. An added one shows at once. */
const foldItems = refFor(fold);

/** Crosses one panel over to the one that takes its place, easing the surface between them. */
const swapItems = refFor(swap);

export { animateItems, foldItems, popItems, swapItems };
