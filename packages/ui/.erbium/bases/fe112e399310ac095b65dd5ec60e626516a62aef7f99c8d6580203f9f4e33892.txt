import { differs } from "@effect-directory/ui/lib/layout-geometry";
import type { Point } from "@effect-directory/ui/lib/layout-geometry";

/*
 * Keeps a scroller where it was while its content changes size. The browser clamps, anchors or
 * snaps the scroll as soon as the content changes, before an animation has given the old size back.
 */

const positions = new WeakMap<Element, Point>();
let listening = false;

const remember = (scroller: Element) => {
  positions.set(scroller, { x: scroller.scrollLeft, y: scroller.scrollTop });
};

/** Starts noting where every scroller is. Safe to call again. */
const listenForScroll = () => {
  if (listening) {
    return;
  }

  listening = true;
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

/** Notes where the scroller around the element is, while nothing moves. */
const rememberScroll = (element: Element) => {
  const scroller = scrollerOf(element);

  if (scroller) {
    remember(scroller);
  }
};

/** Puts the scroller around the element back where it was before its content changed. */
const restoreScroll = (element: Element) => {
  const scroller = scrollerOf(element);
  const position = scroller && positions.get(scroller);

  if (!position) {
    return;
  }

  if (differs(scroller.scrollTop, position.y)) {
    scroller.scrollTop = position.y;
  }

  if (differs(scroller.scrollLeft, position.x)) {
    scroller.scrollLeft = position.x;
  }
};

/**
 * Stops the scroller around the element from snapping, and returns what lets it snap again. It
 * snaps after every layout change, to whichever child it was snapped to, even one that is leaving,
 * which would scroll the list out from under its animation.
 */
const pauseSnapping = (element: Element) => {
  const scroller = scrollerOf(element);

  if (
    !(scroller instanceof HTMLElement) ||
    getComputedStyle(scroller).scrollSnapType === "none"
  ) {
    return null;
  }

  const own = scroller.style.scrollSnapType;
  scroller.style.scrollSnapType = "none";

  return () => {
    scroller.style.scrollSnapType = own;
  };
};

export { listenForScroll, pauseSnapping, rememberScroll, restoreScroll };
