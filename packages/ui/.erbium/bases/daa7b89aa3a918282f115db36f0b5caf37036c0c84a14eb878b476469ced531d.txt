import { prefersReducedMotion } from "@erbium-ui/react/reduced-motion";

/*
 * Animates content that changes in place, with the motion tokens, so every list and form in the
 * design system moves the same way. Two ref callbacks share one engine:
 *
 * - `animateHeight` eases an element's size when anything inside it changes it, clipping what has
 *   not been revealed yet: a field growing an error, a form changing step. A control inside it that
 *   changes size itself, such as a textarea taking another line, lands at once.
 * - `animateItems` animates the element's own children as they come and go. An added child fades
 *   in where it lands, a removed one fades out where it was, the others slide to their new places,
 *   and the element's size eases with them. `animateLayout({ items: "pop" })` scales children in
 *   and out instead, for chips and attachments, and `"collapse"` folds a removed child of a row
 *   down to nothing as the others close in behind it, for tabs. An added one shows at once: a new
 *   tab is already the selected one, and hiding it even briefly reads as a blink. `"swap"` is for
 *   content that takes another's place in one surface: the two cross over while the size eases, all
 *   on one curve, so the surface is never empty and never ahead of what it shows.
 *
 * Use them as refs, `ref={animateItems}`, or merge them with other refs. Only changes made after
 * the element mounts animate, so a page never animates in as it loads. An added child waits for the
 * others to make room, and children added together enter one after another; one that takes a removed
 * child's place crosses over with it at once, so the place is never empty. A change made by typing, such as filtering a list, lands at once, since
 * keys repeat all day; popped items also skip Enter, which adds a chip. Under reduced motion nothing moves and added children only fade in. Nothing animates in a hidden tab
 * or inside a region marked `aria-busy`, where a skeleton owns the reveal. An element nested in
 * another animated one animates itself; the outer one leaves it be.
 *
 * Positions are kept relative to the element, so scrolling or layout moving it as a whole never
 * makes them stale and nothing needs polling. A removed child is put back where it was, out of
 * flow, inert and hidden from assistive tech, only while it leaves; the technique comes from
 * FormKit's AutoAnimate (MIT). Lists of table rows and virtualized lists position their children
 * themselves, so leave those unanimated.
 */

type Enter = "collapse" | "fade" | "pop" | "swap";

interface AnimateLayoutOptions {
  /** Animate the element's children as they are added, removed and moved, not only its size. */
  items?: Enter;
}

interface Point {
  x: number;
  y: number;
}

interface Size {
  height: number;
  width: number;
}

type Place = Point & Size;

type Child = HTMLElement | SVGElement;

/* ------------------------------------------------------------------------------------------ */
/* Motion                                                                                     */
/* ------------------------------------------------------------------------------------------ */

interface Motion {
  exit: number;
  move: number;
  /** Entering and leaving: starts fast, so the change answers at once. */
  out: string;
  /** A surface changing its content: quick to answer, with a long, soft landing. */
  swap: string;
  /** Moving on screen: accelerates and settles, like anything with mass. */
  travel: string;
}

let motion: Motion | undefined;

const milliseconds = (value: string, fallback: number) => {
  const time = value.trim();
  const amount = Number(time.replace(/m?s$/u, ""));

  if (time === "" || Number.isNaN(amount)) {
    return fallback;
  }

  return time.endsWith("ms") ? amount : amount * 1000;
};

// The tokens from theme.css; the fallbacks repeat them for a page that does not emit them. Moves
// and sizes share a duration and curve, so a child never slides past the edge of a box still
// easing. Leaving is faster than entering: the system answers, nobody waits on it.
const readMotion = () => {
  if (!motion) {
    const style = getComputedStyle(document.documentElement);
    const token = (name: string) => style.getPropertyValue(name).trim();

    motion = {
      exit: milliseconds(token("--transition-duration-ui-fast"), 120),
      move: milliseconds(token("--transition-duration-ui-slow"), 240),
      out: token("--ease-ui-out") || "cubic-bezier(0.23, 1, 0.32, 1)",
      swap: token("--ease-ui-drawer") || "cubic-bezier(0.32, 0.72, 0, 1)",
      travel: token("--ease-ui-move") || "cubic-bezier(0.77, 0, 0.175, 1)",
    };
  }

  return motion;
};

// How small an entering or leaving child gets: never from nothing, so it reads as the same thing
// arriving. And how much of the move an entering one waits, so the children it lands among have
// mostly made room before it shows.
const enterScale: Record<Enter, string> = {
  collapse: "0.98",
  fade: "0.98",
  pop: "0.95",
  // Whole panels keep their size, so an animated element inside one measures itself right.
  swap: "1",
};

const enterHold = 0.5;

// From nothing to the child's own opacity, which a disabled row has less of. A lone keyframe is where
// an animation ends unless it says it is the start, and the child would fade out, then pop back.
const arriving = (from: Keyframe = {}): Keyframe[] => [
  { ...from, offset: 0, opacity: 0 },
];

// How much of its place must be free already for an entering child not to wait.
const freeEnough = 0.5;

// How far past the room it has a growing list still shows, for the rings and shadows of its children.
// No more than the smallest gap, `--space-tight`, so it never reaches what comes after the list.
const listSlack = 4;

// Children added together enter one after another, each a little sooner after the last, and all
// within 150ms: 0, 30, 54, 73, 88ms and on.
const staggerOf = (index: number) => 150 * (1 - 0.8 ** index);

// What the person did last. A key repeated all day, such as a letter filtering a list or Backspace
// removing a chip, should never wait on an animation. A key that presses something, such as Enter
// sending a prompt, is a click by other means.
interface Input {
  at: number;
  kind: "pointer" | "press" | "typing";
}

let lastInput: Input = {
  at: Number.NEGATIVE_INFINITY,
  kind: "pointer",
};

const noteInput = (kind: Input["kind"]) => {
  lastInput = { at: performance.now(), kind };
};

// A space typed in a field is text; elsewhere it presses what has focus.
const isPress = ({ key, repeat, target }: KeyboardEvent) => {
  if (repeat || key !== " ") {
    return !repeat && key === "Enter";
  }

  return (
    target instanceof Element &&
    target.closest("input, textarea, [contenteditable]") === null
  );
};

const listenForInput = () => {
  document.addEventListener(
    "keydown",
    (event) => {
      noteInput(isPress(event) ? "press" : "typing");
    },
    { capture: true }
  );
  document.addEventListener(
    "pointerdown",
    () => {
      noteInput("pointer");
    },
    { capture: true }
  );
};

// Enter adds chip after chip, so popped items take it as typing; rows arrive one at a time.
// A swap is never what typing asked for, even when a key such as Escape answered it.
const isTyped = (items: Enter) => {
  const { at, kind } = lastInput;

  if (items === "swap" || performance.now() - at >= 150) {
    return false;
  }

  return kind === "typing" || (kind === "press" && items === "pop");
};

const isStill = (element: Element) =>
  document.visibilityState === "hidden" ||
  element.closest("[aria-busy='true']") !== null;

/* ------------------------------------------------------------------------------------------ */
/* Measuring                                                                                  */
/* ------------------------------------------------------------------------------------------ */

// How much larger or smaller than its layout a transform draws a length. `offsetWidth` and
// `offsetHeight` ignore transforms but are rounded, so under a pixel apart is no transform.
const scaleOf = (drawn: number, laidOut: number) =>
  laidOut > 0 && Math.abs(drawn - laidOut) >= 1 ? drawn / laidOut : 1;

const scalesOf = (element: Element): Point => {
  if (!(element instanceof HTMLElement)) {
    return { x: 1, y: 1 };
  }

  const { height, width } = element.getBoundingClientRect();

  return {
    x: scaleOf(width, element.offsetWidth),
    y: scaleOf(height, element.offsetHeight),
  };
};

// The size layout gave the element, whatever scales it on screen, such as a dialog zooming in.
// Nothing reports a transform ending, so a drawn size kept from then would read as a change later.
const sizeOf = (element: Element): Size => {
  const { height, width } = element.getBoundingClientRect();
  const scale = scalesOf(element);

  return { height: height / scale.y, width: width / scale.x };
};

const differs = (a: number, b: number) => Math.abs(a - b) >= 0.5;

const pixels = (value: string) => Number(value.replace("px", "")) || 0;

// The element's margins as drawn now, on the sides a change in size is held at.
const marginsOf = (element: Element) => {
  const style = getComputedStyle(element);

  return {
    blockEnd: pixels(style.marginBlockEnd),
    inlineEnd: pixels(style.marginInlineEnd),
    inlineStart: pixels(style.marginInlineStart),
  };
};

const isRtl = (element: Element) =>
  getComputedStyle(element).direction === "rtl";

// Controls that size themselves to what is put in them. A frame around one, with a toolbar or chips,
// marks itself with `data-self-sizing` so it counts as a whole.
const selfSizing = "textarea, [contenteditable], [data-self-sizing]";

// The outermost self-sizing controls on show inside the element, with their sizes.
const controlsOf = (element: Element) => {
  const controls = new Map<Element, Size>();

  for (const control of element.querySelectorAll(selfSizing)) {
    const outer = control.parentElement?.closest(selfSizing) ?? element;
    const size = sizeOf(control);

    // One shown or hidden as a whole is the element's change, not the control's.
    if ((outer === element || !element.contains(outer)) && size.height !== 0) {
      controls.set(control, size);
    }
  }

  return controls;
};

// The part of `change` that `own` accounts for: never more than it, nor against it.
const shareOf = (change: number, own: number) =>
  Math.min(Math.max(own, Math.min(change, 0)), Math.max(change, 0));

const isChild = (node: Node): node is Child =>
  node instanceof HTMLElement || node instanceof SVGElement;

const translateOf = (element: Element): Point => {
  const [x = "0", y = "0"] = getComputedStyle(element).translate.split(" ");

  if (x === "none") {
    return { x: 0, y: 0 };
  }

  return { x: Number(x.replace("px", "")), y: Number(y.replace("px", "")) };
};

// The area two places share.
const overlapOf = (a: Place, b: Place) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

const isOnScreen = ({ height, width, x, y }: Place) =>
  y + height > 0 &&
  x + width > 0 &&
  y < window.innerHeight &&
  x < window.innerWidth;

// The last scroll position of every scroller, so a change that clamps or anchors a scroll can put
// it back while the change eases out.
const scrolled = new WeakMap<Element, Point>();
let listening = false;

const remember = (scroller: Element) => {
  scrolled.set(scroller, { x: scroller.scrollLeft, y: scroller.scrollTop });
};

const listen = () => {
  if (listening) {
    return;
  }

  listening = true;
  listenForInput();
  // oxlint-disable-next-line github/prefer-observers -- no observer reports scroll positions; one capturing listener records them for every scroller.
  document.addEventListener(
    "scroll",
    (event) => {
      if (event.target instanceof Element) {
        remember(event.target);
      } else if (document.scrollingElement) {
        remember(document.scrollingElement);
      }
    },
    { capture: true }
  );
};

const scrollerOf = (element: Element) => {
  for (
    let parent = element.parentElement;
    parent && parent !== document.body;
    parent = parent.parentElement
  ) {
    const { overflowX, overflowY } = getComputedStyle(parent);

    if (/auto|scroll|overlay/u.test(`${overflowX} ${overflowY}`)) {
      return parent;
    }
  }

  return document.scrollingElement;
};

/* ------------------------------------------------------------------------------------------ */
/* Watching                                                                                   */
/* ------------------------------------------------------------------------------------------ */

const watched = new WeakSet<Node>();
const leaving = new WeakSet<Node>();

// A change belongs to the element unless it happened inside a nested animated element, which
// animates it, or only moved children that are leaving.
const owns = (element: Element, record: MutationRecord) => {
  const nodes = [...record.addedNodes, ...record.removedNodes];

  if (record.type === "childList" && nodes.every((node) => leaving.has(node))) {
    return false;
  }

  for (
    let node: Node | null = record.target;
    node && node !== element;
    node = node.parentNode
  ) {
    if (watched.has(node) || leaving.has(node)) {
      return false;
    }
  }

  return true;
};

class Layout {
  readonly element: HTMLElement;
  readonly items: Enter | undefined;
  // Nothing is known until the first measurement, which the resize observer delivers before the
  // first paint; a change before it lands as it is.
  measured = false;
  size: Size = { height: 0, width: 0 };
  places = new Map<Element, Place>();
  // Measured together with `size`, so the two always describe the same moment.
  controls = new Map<Element, Size>();
  resizing: Animation | null = null;
  // Whether the last change in width moved the left edge and left the right one where it was.
  keepsRight = false;
  readonly moving = new Map<Element, Animation>();
  readonly entering = new Map<Element, Animation>();
  readonly exits = new Set<Animation>();
  readonly resizes: ResizeObserver;
  readonly mutations: MutationObserver;
  // A scroller whose snapping is paused while children move, and its own value to put back.
  snapping: { scroller: HTMLElement; value: string } | null = null;

  constructor(element: HTMLElement, items: Enter | undefined) {
    this.element = element;
    this.items = items;
    this.resizes = new ResizeObserver(() => {
      this.settle();
    });
    this.mutations = new MutationObserver((records) => {
      this.change(records);
    });

    listen();
    watched.add(element);
    this.resizes.observe(element);

    if (items === undefined) {
      this.mutations.observe(element, {
        attributes: true,
        characterData: true,
        childList: true,
        subtree: true,
      });
    } else {
      for (const child of this.children()) {
        this.resizes.observe(child);
      }

      this.mutations.observe(element, { childList: true });
    }
  }

  stop() {
    watched.delete(this.element);
    this.resizes.disconnect();
    this.mutations.disconnect();
    this.resumeSnapping();

    this.resizing?.cancel();

    for (const animation of [
      ...this.moving.values(),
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

  // Where a child sits relative to the element's border box and its own scroll.
  placesOf() {
    const { element } = this;
    const origin = element.getBoundingClientRect();
    const scale = scalesOf(element);

    return new Map(
      this.children().map((child) => {
        const { height, left, top, width } = child.getBoundingClientRect();

        const place = {
          height: height / scale.y,
          width: width / scale.x,
          x: (left - origin.left) / scale.x + element.scrollLeft,
          y: (top - origin.top) / scale.y + element.scrollTop,
        };

        return [child, place] as const;
      })
    );
  }

  // Where a place is on screen now.
  onScreen(place: Place, by?: Point): Place {
    const origin = this.element.getBoundingClientRect();

    return {
      ...place,
      x: origin.left + place.x - this.element.scrollLeft + (by?.x ?? 0),
      y: origin.top + place.y - this.element.scrollTop + (by?.y ?? 0),
    };
  }

  // Remembers where everything settled, so the next change knows where it started. Runs only
  // while nothing moves: an animation draws things away from where layout put them.
  isBusy() {
    return (
      this.resizing !== null || this.moving.size > 0 || this.entering.size > 0
    );
  }

  settle() {
    if (this.isBusy()) {
      return;
    }

    this.resumeSnapping();
    this.measured = true;
    this.size = sizeOf(this.element);

    if (this.items === undefined) {
      this.controls = controlsOf(this.element);
    } else {
      this.places = this.placesOf();
    }

    const scroller = scrollerOf(this.element);

    if (scroller) {
      remember(scroller);
    }
  }

  // A snapping scroller snaps again after every layout change, to whichever child it was snapped
  // to, even one that is leaving, and would scroll the list out from under the animation. It
  // waits until everything has settled, and nothing is ever between snap points then.
  pauseSnapping() {
    const scroller = scrollerOf(this.element);

    if (
      this.snapping ||
      !(scroller instanceof HTMLElement) ||
      getComputedStyle(scroller).scrollSnapType === "none"
    ) {
      return;
    }

    this.snapping = { scroller, value: scroller.style.scrollSnapType };
    scroller.style.scrollSnapType = "none";
  }

  resumeSnapping() {
    if (this.snapping) {
      this.snapping.scroller.style.scrollSnapType = this.snapping.value;
      this.snapping = null;
    }
  }

  track(animation: Animation, done: () => void) {
    animation.addEventListener("finish", () => {
      done();
      this.settle();
    });
  }

  // DOM changes are delivered after they land but before they are painted.
  change(records: MutationRecord[]) {
    const own = records.filter((record) => owns(this.element, record));

    if (own.length === 0) {
      return;
    }

    const reducedMotion = prefersReducedMotion(
      this.element.ownerDocument.defaultView
    );

    const instant =
      isStill(this.element) ||
      (this.items === undefined ? reducedMotion : isTyped(this.items));

    if (!this.measured || instant) {
      this.finishAll();

      return;
    }

    // Under reduced motion nothing moves; added children still fade in, so the change is seen.
    if (this.items !== undefined && reducedMotion) {
      if (this.items === "collapse") {
        this.finishAll();
      } else {
        this.fadeIn(own);
      }

      return;
    }

    if (this.items !== undefined) {
      this.pauseSnapping();
    }

    const drawn = this.interrupt();
    const from = drawn.size;
    const to = sizeOf(this.element);

    if (this.items === undefined) {
      const controls = controlsOf(this.element);

      // A field shown or hidden as a whole appears at once, like any other element.
      if (from.height !== 0 && to.height !== 0) {
        const landed = this.landedBy(controls, to);

        this.resize(
          {
            height: from.height + landed.height,
            width: from.width + landed.width,
          },
          to
        );
      }

      this.size = to;
      this.controls = controls;

      return;
    }

    const before = this.places;
    const next = this.placesOf();

    const atStart = this.resizesAtStart(from, to);

    // Places count from the left, so where the right edge stays put, they shift with the width.
    this.keepsRight = atStart !== isRtl(this.element);
    const shift = this.keepsRight ? to.width - this.size.width : 0;

    const started = new Map(
      [...before].map(
        ([child, place]) => [child, { ...place, x: place.x + shift }] as const
      )
    );

    // A list grows from nothing, since its first item is a change to it too.
    if (this.resize(from, to, atStart)) {
      this.restoreScroll();
    }

    const free = this.removeChildren(own, started, this.items);

    // What it grows by at its start is clipped until it is there, and nobody else is in it.
    if (atStart && to.width > this.size.width) {
      const width = to.width - this.size.width;
      const x = this.keepsRight ? 0 : this.size.width;

      free.push({ width, x, height: to.height, y: 0 });
    }

    this.moveChildren(started, next, drawn.offsets, this.items, free);
    this.places = next;
    this.size = to;

    if (!this.isBusy()) {
      this.resumeSnapping();
    }
  }

  // How much of the change in size since the last measurement the controls made themselves. Easing
  // that would clip what sits at a control's end, such as a composer's toolbar, and move the
  // control after the text in it.
  landedBy(controls: Map<Element, Size>, to: Size): Size {
    const own = { height: 0, width: 0 };

    for (const [control, size] of controls) {
      const before = this.controls.get(control);

      if (before) {
        own.height += size.height - before.height;
        own.width += size.width - before.width;
      }
    }

    return {
      height: shareOf(to.height - this.size.height, own.height),
      width: shareOf(to.width - this.size.width, own.width),
    };
  }

  fadeIn(records: MutationRecord[]) {
    this.finishAll();

    const { exit, out } = readMotion();

    for (const record of records) {
      for (const node of record.addedNodes) {
        if (isChild(node) && node.parentNode === this.element) {
          this.resizes.observe(node);
          node.animate(arriving(), {
            duration: exit,
            easing: out,
          });
        }
      }
    }
  }

  // Lands everything now. The finish events come a frame later, and in a hidden tab not at all, so
  // it measures without them; otherwise the next change would start from an old size.
  finishAll() {
    const animations = [
      ...(this.resizing ? [this.resizing] : []),
      ...this.moving.values(),
      ...this.entering.values(),
    ];

    this.resizing = null;
    this.moving.clear();
    this.entering.clear();

    for (const animation of animations) {
      animation.finish();
    }

    this.settle();
  }

  // Stops what is moving, noting where it was drawn, so an interrupted change continues from
  // there instead of jumping.
  interrupt() {
    const held = marginsOf(this.element);
    const offsets = new Map<Element, Point>();

    for (const child of this.moving.keys()) {
      offsets.set(child, translateOf(child));
    }

    this.resizing?.cancel();
    this.resizing = null;

    // The margin the resize held past the element's own is what it still looked bigger by.
    const base = marginsOf(this.element);

    const size = {
      height: this.size.height + held.blockEnd - base.blockEnd,
      width:
        this.size.width +
        held.inlineEnd -
        base.inlineEnd +
        held.inlineStart -
        base.inlineStart,
    };

    for (const animation of this.moving.values()) {
      animation.cancel();
    }

    this.moving.clear();

    // What is left is the child's own translate, if it has one.
    for (const [child, drawn] of offsets) {
      const own = translateOf(child);

      offsets.set(child, { x: drawn.x - own.x, y: drawn.y - own.y });
    }

    return { offsets, size };
  }

  // How what stays gets to its new place. A fold starts fast, and what follows it keeps to its
  // curve, or a gap would open between them.
  curve() {
    const { out, swap, travel } = readMotion();

    if (this.items === "swap") {
      return swap;
    }

    return this.items === "collapse" ? out : travel;
  }

  // Whether the element's inline end stays put and its start is what moves, as for filters after a
  // search field that takes the rest of the row. No style tells, so this holds the old width at the
  // start for a moment, unpainted, and sees whether the end moves.
  resizesAtStart(from: Size, to: Size) {
    const by = from.width - to.width;

    if (!differs(by, 0)) {
      return false;
    }

    const { element } = this;
    const rtl = isRtl(element);

    const endOf = () => {
      const { left, right, width } = element.getBoundingClientRect();

      return { end: rtl ? left : right, width };
    };

    const settled = endOf();
    const marginInlineStart = `${marginsOf(element).inlineStart + by}px`;

    const probe = element.animate(
      [{ marginInlineStart }, { marginInlineStart }],
      { duration: 1000 }
    );

    const held = endOf();
    probe.cancel();

    // One that stretches to fill the row would keep its end too, by changing width.
    return (
      !differs(held.end, settled.end) && !differs(held.width, settled.width)
    );
  }

  resize(from: Size, to: Size, atStart = false) {
    const { move } = readMotion();
    const by = { x: from.width - to.width, y: from.height - to.height };

    if (!differs(by.x, 0) && !differs(by.y, 0)) {
      return false;
    }

    const { element } = this;
    const own = marginsOf(element);

    // The element takes its new size at once, so nothing inside it is squeezed or stretched. A
    // margin past its own holds its old size for what is around it, then lets go. It is on the side
    // that moves, so what sits at the other one stays still.
    const side = atStart ? "marginInlineStart" : "marginInlineEnd";
    const ownInline = atStart ? own.inlineStart : own.inlineEnd;

    const held: Keyframe = {
      marginBlockEnd: `${own.blockEnd + by.y}px`,
      [side]: `${ownInline + by.x}px`,
    };

    const released: Keyframe = {
      marginBlockEnd: `${own.blockEnd}px`,
      [side]: `${ownInline}px`,
    };

    // What it grew by shows only as the margin lets go, or it would be drawn over what comes after
    // the element. The other edges stay unclipped, for focus rings, halos and shadows. A list's
    // children slide within the same edge, so it clips only past them, and not at its inline end.
    const isList = this.items !== undefined;
    const clipsInline = atStart || !isList;

    const grew = {
      x: clipsInline ? Math.max(0, -by.x) : 0,
      y: Math.max(0, -by.y),
    };

    // The edge of a swap is its surface's, which what leaves must not hang out of as it shrinks.
    const isSwap = this.items === "swap";
    const end = isSwap ? -by.y : grew.y;

    if (grew.x > 0 || end !== 0) {
      const atLeft = atStart !== isRtl(element);
      const slack = isList && !isSwap ? listSlack : 0;

      const edges = (y: number, x: number) => {
        const open = "-100vmax";
        const bottom = end === 0 ? open : `${y - slack}px`;
        const inline = grew.x > 0 ? `${x - slack}px` : open;

        return `inset(${open} ${atLeft ? open : inline} ${bottom} ${atLeft ? inline : open})`;
      };

      held.clipPath = edges(end, grew.x);
      released.clipPath = edges(0, 0);
    }

    // One animation moves both. A margin animates with layout and a clip may not, so on their own
    // a busy frame would leave the margin behind and show what there is no room for yet.
    // oxlint-disable-next-line react-doctor/no-layout-property-animation -- the space around the element is what changes; a transform would not move the content around it.
    const animation = element.animate([held, released], {
      duration: move,
      easing: this.curve(),
    });

    this.resizing = animation;
    this.track(animation, () => {
      if (this.resizing === animation) {
        this.resizing = null;
      }
    });

    return true;
  }

  // The old size is back for now, so a scroll the change clamped or anchoring moved can go back
  // too, and then follows the size as it eases.
  restoreScroll() {
    const scroller = scrollerOf(this.element);
    const last = scroller ? scrolled.get(scroller) : undefined;

    if (!scroller || !last) {
      return;
    }

    if (differs(scroller.scrollTop, last.y)) {
      scroller.scrollTop = last.y;
    }

    if (differs(scroller.scrollLeft, last.x)) {
      scroller.scrollLeft = last.x;
    }
  }

  // Lets the removed children leave, and returns the places they free.
  removeChildren(
    records: MutationRecord[],
    before: Map<Element, Place>,
    kind: Enter
  ) {
    const free: Place[] = [];

    for (const record of records) {
      for (const node of record.removedNodes) {
        const place = isChild(node) ? before.get(node) : undefined;

        // A node moved within the element is removed and added again; it stays.
        if (isChild(node) && place && node.parentNode !== this.element) {
          this.resizes.unobserve(node);
          this.leave(node, place, record.nextSibling, kind);
          free.push(place);
        }
      }

      for (const node of record.addedNodes) {
        if (isChild(node) && node.parentNode === this.element) {
          this.resizes.observe(node);
        }
      }
    }

    return free;
  }

  moveChildren(
    before: Map<Element, Place>,
    next: Map<Element, Place>,
    offsets: Map<Element, Point>,
    kind: Enter,
    free: Place[]
  ) {
    const { move } = readMotion();
    let entered = 0;

    // Waiting for room that is there already would only leave it empty.
    const isFree = (place: Place) =>
      kind === "swap" ||
      free.reduce((sum, room) => sum + overlapOf(place, room), 0) >
        place.width * place.height * freeEnough;

    for (const [child, place] of next) {
      const start = before.get(child);

      if (!start) {
        const waits = !isFree(place);
        const delay = waits ? move * enterHold + staggerOf(entered) : 0;

        if (
          kind !== "collapse" &&
          this.enter(child, place, kind, delay) &&
          waits
        ) {
          entered += 1;
        }

        continue;
      }

      const offset = offsets.get(child) ?? { x: 0, y: 0 };

      const by = {
        x: start.x + offset.x - place.x,
        y: start.y + offset.y - place.y,
      };

      // What stays in a swap only waits its turn, hidden, and has no place to come from.
      const seen =
        kind !== "swap" &&
        (isOnScreen(this.onScreen(place)) ||
          isOnScreen(this.onScreen(place, by)));

      if (seen && (differs(by.x, 0) || differs(by.y, 0))) {
        this.slide(child, by);
      }
    }
  }

  enter(child: Element, place: Place, kind: Enter, delay: number) {
    if (
      place.width === 0 ||
      place.height === 0 ||
      !isOnScreen(this.onScreen(place))
    ) {
      return false;
    }

    const { exit, move, out } = readMotion();
    const scale = enterScale[kind];
    const isSwap = kind === "swap";

    const animation = child.animate(arriving({ scale }), {
      delay,
      // As long as another child takes to leave, on the same curve, so the two add up.
      duration: isSwap ? move : exit,
      easing: isSwap ? this.curve() : out,
      fill: "backwards",
    });

    this.entering.set(child, animation);
    this.track(animation, () => {
      this.entering.delete(child);
    });

    return true;
  }

  slide(child: Element, by: Point) {
    const { move } = readMotion();

    const animation = child.animate(
      [{ translate: `${by.x}px ${by.y}px` }, { translate: "0px 0px" }],
      { composite: "add", duration: move, easing: this.curve() }
    );

    this.moving.set(child, animation);
    this.track(animation, () => {
      if (this.moving.get(child) === animation) {
        this.moving.delete(child);
      }
    });
  }

  // Puts a removed child back where it was, out of flow, while it fades out.
  leave(child: Child, place: Place, next: Node | null, kind: Enter) {
    const entry = this.entering.get(child);
    this.entering.delete(child);

    if (!isOnScreen(this.onScreen(place))) {
      entry?.cancel();

      return;
    }

    const { element } = this;

    // It stays marked as leaving: nothing puts a removed node back.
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

    if (
      (next instanceof Element || next instanceof CharacterData) &&
      next.parentNode === element
    ) {
      next.before(child);
    } else {
      element.append(child);
    }

    // It leaves from the opacity it was drawn at, even partway through entering.
    const { opacity } = getComputedStyle(child);
    entry?.cancel();

    // Wherever its containing block is, move it by what it is off by.
    const at = child.getBoundingClientRect();
    const target = this.onScreen(place);

    // From the edge that stays put, so another change in width meanwhile does not carry it along.
    if (this.keepsRight) {
      child.style.left = "auto";
      child.style.right = "0px";
      child.style.right = `${child.getBoundingClientRect().left - target.x}px`;
    } else {
      child.style.left = `${target.x - at.left}px`;
    }

    child.style.top = `${target.y - at.top}px`;

    const { exit, move, out } = readMotion();

    const animation =
      kind === "collapse"
        ? this.fold(child, place, opacity, move, out)
        : child.animate(
            [
              { opacity, scale: "1" },
              { opacity: 0, scale: enterScale[kind] },
            ],
            {
              duration: kind === "swap" ? move : exit,
              easing: kind === "swap" ? this.curve() : out,
              fill: "forwards",
            }
          );

    this.exits.add(animation);
    animation.addEventListener("finish", () => {
      this.exits.delete(animation);
      child.remove();
    });
  }

  // Narrows a leaving child to nothing towards its start edge, blurring as it goes.
  fold(
    child: Child,
    { width }: Place,
    opacity: string,
    duration: number,
    easing: string
  ) {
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
      { duration, easing, fill: "forwards" }
    );
  }
}

/* ------------------------------------------------------------------------------------------ */
/* Refs                                                                                       */
/* ------------------------------------------------------------------------------------------ */

interface Watcher {
  layout: Layout;
  users: number;
}

const watchers = new WeakMap<HTMLElement, Watcher>();

const attach = (element: HTMLElement, items: Enter | undefined) => {
  let watcher = watchers.get(element);

  if (!watcher) {
    watcher = { layout: new Layout(element, items), users: 0 };
    watchers.set(element, watcher);
  }

  const current = watcher;

  current.users += 1;

  return () => {
    current.users -= 1;

    // Components that merge refs can detach and attach this again in the commit that changed the
    // content. Stopping after that commit's changes are delivered keeps one watcher, which still
    // knows where everything was before them, so the change animates.
    queueMicrotask(() => {
      if (current.users === 0 && watchers.get(element) === current) {
        current.layout.stop();
        watchers.delete(element);
      }
    });
  };
};

type LayoutRef = (element: HTMLElement | null) => (() => void) | undefined;

const refs = new Map<Enter | undefined, LayoutRef>();

/** A ref callback that animates the element's layout changes. The same options give the same ref. */
const animateLayout = ({ items }: AnimateLayoutOptions = {}) => {
  let ref = refs.get(items);

  if (!ref) {
    ref = (element) => (element ? attach(element, items) : undefined);
    refs.set(items, ref);
  }

  return ref;
};

/** Eases the element's size when its content changes it. */
const animateHeight = animateLayout();

/** Animates the element's children as they are added, removed and moved, and its size with them. */
const animateItems = animateLayout({ items: "fade" });

export { animateHeight, animateItems, animateLayout };

export type { AnimateLayoutOptions };
