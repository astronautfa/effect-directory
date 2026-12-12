import { prefersReducedMotion } from "@erbium-ui/react/reduced-motion";

/*
 * Animates content that changes in place, with the motion tokens, so every list and form in the
 * design system moves the same way. Two ref callbacks share one engine:
 *
 * - `animateHeight` eases an element's size when anything inside it changes it, clipping what has
 *   not been revealed yet: a field growing an error, a form changing step.
 * - `animateItems` animates the element's own children as they come and go. An added child fades
 *   in where it lands, a removed one fades out where it was, the others slide to their new places,
 *   and the element's size eases with them. `animateLayout({ items: "pop" })` scales children in
 *   and out instead, for chips and attachments.
 *
 * Use them as refs, `ref={animateItems}`, or merge them with other refs. Only changes made after
 * the element mounts animate, so a page never animates in as it loads. Children added together
 * enter one after another. A change a key made lands at once, since keys repeat all day. Under
 * reduced motion nothing moves and added children only fade in. Nothing animates in a hidden tab
 * or inside a region marked `aria-busy`, where a skeleton owns the reveal. An element nested in
 * another animated one animates itself; the outer one leaves it be.
 *
 * Positions are kept relative to the element, so scrolling or layout moving it as a whole never
 * makes them stale and nothing needs polling. A removed child is put back where it was, out of
 * flow, inert and hidden from assistive tech, only while it leaves; the technique comes from
 * FormKit's AutoAnimate (MIT). Lists of table rows and virtualized lists position their children
 * themselves, so leave those unanimated.
 */

type Enter = "fade" | "pop";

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
      travel: token("--ease-ui-move") || "cubic-bezier(0.77, 0, 0.175, 1)",
    };
  }

  return motion;
};

// How small an entering or leaving child gets: never from nothing, so it reads as the same thing
// arriving. And how much of the move an entering one waits, so the children it lands among have
// mostly made room before it shows.
const enterScale: Record<Enter, string> = { fade: "0.98", pop: "0.95" };
const enterHold = 0.5;

// Children added together enter one after another, each a little sooner after the last, and all
// within 150ms: 0, 30, 54, 73, 88ms and on.
const staggerOf = (index: number) => 150 * (1 - 0.8 ** index);

// What the person did last, so a change a key made lands at once. A key repeated all day, such
// as Enter adding a chip or Backspace removing one, should never wait on an animation.
let lastInput = { at: Number.NEGATIVE_INFINITY, keyboard: false };

const noteInput = (keyboard: boolean) => () => {
  lastInput = { at: performance.now(), keyboard };
};

const listenForInput = () => {
  document.addEventListener("keydown", noteInput(true), { capture: true });
  document.addEventListener("pointerdown", noteInput(false), { capture: true });
};

const isFromKeyboard = () =>
  lastInput.keyboard && performance.now() - lastInput.at < 150;

const isStill = (element: Element) =>
  document.visibilityState === "hidden" ||
  element.closest("[aria-busy='true']") !== null;

/* ------------------------------------------------------------------------------------------ */
/* Measuring                                                                                  */
/* ------------------------------------------------------------------------------------------ */

const sizeOf = (element: Element): Size => {
  const { height, width } = element.getBoundingClientRect();

  return { height, width };
};

const differs = (a: number, b: number) => Math.abs(a - b) >= 0.5;

const pixels = (value: string) => Number(value.replace("px", "")) || 0;

// The element's margins past its block end and inline end, as drawn now.
const marginsOf = (element: Element): Point => {
  const style = getComputedStyle(element);

  return {
    x: pixels(style.marginInlineEnd),
    y: pixels(style.marginBlockEnd),
  };
};

const isChild = (node: Node): node is Child =>
  node instanceof HTMLElement || node instanceof SVGElement;

const translateOf = (element: Element): Point => {
  const [x = "0", y = "0"] = getComputedStyle(element).translate.split(" ");

  if (x === "none") {
    return { x: 0, y: 0 };
  }

  return { x: Number(x.replace("px", "")), y: Number(y.replace("px", "")) };
};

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
  resizing: Animation[] = [];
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

    for (const animation of [
      ...this.resizing,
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

    return new Map(
      this.children().map((child) => {
        const { height, left, top, width } = child.getBoundingClientRect();

        const place = {
          height,
          width,
          x: left - origin.left + element.scrollLeft,
          y: top - origin.top + element.scrollTop,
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
      this.resizing.length > 0 || this.moving.size > 0 || this.entering.size > 0
    );
  }

  settle() {
    if (this.isBusy()) {
      return;
    }

    this.resumeSnapping();
    this.measured = true;
    this.size = sizeOf(this.element);

    if (this.items !== undefined) {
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
      (this.items === undefined ? reducedMotion : isFromKeyboard());

    if (!this.measured || instant) {
      this.finishAll();

      return;
    }

    // Under reduced motion nothing moves; added children still fade in, so the change is seen.
    if (this.items !== undefined && reducedMotion) {
      this.fadeIn(own);

      return;
    }

    if (this.items !== undefined) {
      this.pauseSnapping();
    }

    const drawn = this.interrupt();
    const from = drawn.size;
    const to = sizeOf(this.element);

    if (this.items === undefined) {
      // A field shown or hidden as a whole appears at once, like any other element.
      if (from.height !== 0 && to.height !== 0) {
        this.resize(from, to);
      }

      this.size = to;

      return;
    }

    const before = this.places;
    const next = this.placesOf();

    // A list grows from nothing, since its first item is a change to it too.
    if (this.resize(from, to)) {
      this.restoreScroll();
    }

    this.removeChildren(own, before, this.items);
    this.moveChildren(before, next, drawn.offsets, this.items);
    this.places = next;
    this.size = to;

    if (!this.isBusy()) {
      this.resumeSnapping();
    }
  }

  fadeIn(records: MutationRecord[]) {
    this.finishAll();

    const { exit, out } = readMotion();

    for (const record of records) {
      for (const node of record.addedNodes) {
        if (isChild(node) && node.parentNode === this.element) {
          this.resizes.observe(node);
          node.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: exit,
            easing: out,
          });
        }
      }
    }
  }

  finishAll() {
    for (const animation of [
      ...this.resizing,
      ...this.moving.values(),
      ...this.entering.values(),
    ]) {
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

    for (const animation of this.resizing) {
      animation.cancel();
    }

    this.resizing = [];

    // The margin the resize held past the element's own is what it still looked bigger by.
    const base = marginsOf(this.element);

    const size = {
      height: this.size.height + held.y - base.y,
      width: this.size.width + held.x - base.x,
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

  resize(from: Size, to: Size) {
    const { move, travel } = readMotion();
    const by = { x: from.width - to.width, y: from.height - to.height };

    if (!differs(by.x, 0) && !differs(by.y, 0)) {
      return false;
    }

    const { element } = this;
    const timing = { duration: move, easing: travel };

    // The element takes its new size at once, so nothing inside it is squeezed or stretched. A
    // margin past its own holds its old size for what is around it, then lets go.
    // oxlint-disable-next-line react-doctor/no-layout-property-animation -- the space around the element is what changes; a transform would not move the content around it.
    const margin = element.animate(
      [
        { marginBlockEnd: `${by.y}px`, marginInlineEnd: `${by.x}px` },
        { marginBlockEnd: "0px", marginInlineEnd: "0px" },
      ],
      { ...timing, composite: "add" }
    );

    this.resizing = [margin];
    this.track(margin, () => {
      if (this.resizing.includes(margin)) {
        this.resizing = [];
      }
    });

    // What it grew by shows as the margin lets go. The other edges stay unclipped, for focus
    // rings, halos and shadows. A list is not clipped: its new children stay hidden until there is
    // room, and the rest slide on the curve the space around them eases on, so a clip would only
    // cut through them.
    const grew = { x: Math.max(0, -by.x), y: Math.max(0, -by.y) };

    if (this.items === undefined && (grew.x > 0 || grew.y > 0)) {
      const rtl = getComputedStyle(element).direction === "rtl";

      const edges = (y: number, x: number) => {
        const open = "-100vmax";
        const bottom = grew.y > 0 ? `${y}px` : open;
        const end = grew.x > 0 ? `${x}px` : open;

        return `inset(${open} ${rtl ? open : end} ${bottom} ${rtl ? end : open})`;
      };

      this.resizing.push(
        element.animate(
          [{ clipPath: edges(grew.y, grew.x) }, { clipPath: edges(0, 0) }],
          timing
        )
      );
    }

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

  removeChildren(
    records: MutationRecord[],
    before: Map<Element, Place>,
    kind: Enter
  ) {
    for (const record of records) {
      for (const node of record.removedNodes) {
        const place = isChild(node) ? before.get(node) : undefined;

        // A node moved within the element is removed and added again; it stays.
        if (isChild(node) && place && node.parentNode !== this.element) {
          this.resizes.unobserve(node);
          this.leave(node, place, record.nextSibling, kind);
        }
      }

      for (const node of record.addedNodes) {
        if (isChild(node) && node.parentNode === this.element) {
          this.resizes.observe(node);
        }
      }
    }
  }

  moveChildren(
    before: Map<Element, Place>,
    next: Map<Element, Place>,
    offsets: Map<Element, Point>,
    kind: Enter
  ) {
    let entered = 0;

    for (const [child, place] of next) {
      const start = before.get(child);

      if (!start) {
        if (this.enter(child, place, kind, staggerOf(entered))) {
          entered += 1;
        }

        continue;
      }

      const offset = offsets.get(child) ?? { x: 0, y: 0 };

      const by = {
        x: start.x + offset.x - place.x,
        y: start.y + offset.y - place.y,
      };

      const seen =
        isOnScreen(this.onScreen(place)) ||
        isOnScreen(this.onScreen(place, by));

      if (seen && (differs(by.x, 0) || differs(by.y, 0))) {
        this.slide(child, by);
      }
    }
  }

  enter(child: Element, place: Place, kind: Enter, stagger: number) {
    if (
      place.width === 0 ||
      place.height === 0 ||
      !isOnScreen(this.onScreen(place))
    ) {
      return false;
    }

    const { move, out } = readMotion();
    const scale = enterScale[kind];
    const hold = move * enterHold;

    const animation = child.animate(
      [
        { opacity: 0, scale },
        { opacity: 1, scale: "1" },
      ],
      {
        delay: hold + stagger,
        duration: move - hold,
        easing: out,
        fill: "backwards",
      }
    );

    this.entering.set(child, animation);
    this.track(animation, () => {
      this.entering.delete(child);
    });

    return true;
  }

  slide(child: Element, by: Point) {
    const { move, travel } = readMotion();

    const animation = child.animate(
      [{ translate: `${by.x}px ${by.y}px` }, { translate: "0px 0px" }],
      { composite: "add", duration: move, easing: travel }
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
    const opacity = entry?.effect?.getComputedTiming().progress ?? 1;

    entry?.cancel();
    this.entering.delete(child);

    if (!isOnScreen(this.onScreen(place))) {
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

    // Wherever its containing block is, move it by what it is off by.
    const at = child.getBoundingClientRect();
    const target = this.onScreen(place);

    child.style.left = `${target.x - at.left}px`;
    child.style.top = `${target.y - at.top}px`;

    const { exit, out } = readMotion();

    const animation = child.animate(
      [
        { opacity, scale: "1" },
        { opacity: 0, scale: enterScale[kind] },
      ],
      { duration: exit, easing: out, fill: "forwards" }
    );

    this.exits.add(animation);
    animation.addEventListener("finish", () => {
      this.exits.delete(animation);
      child.remove();
    });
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
