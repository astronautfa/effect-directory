interface Point {
  x: number;
  y: number;
}

interface Size {
  height: number;
  width: number;
}

type Place = Point & Size;

/** Whether two lengths are far enough apart to see. */
const differs = (a: number, b: number) => Math.abs(a - b) >= 0.5;

const pixels = (value: string) => Number(value.replace("px", "")) || 0;

// `offsetWidth` and `offsetHeight` ignore transforms but are rounded, so under a pixel apart is no
// transform.
const scaleOf = (drawn: number, laidOut: number) =>
  laidOut > 0 && Math.abs(drawn - laidOut) >= 1 ? drawn / laidOut : 1;

/** How much larger or smaller than its layout the element is drawn. */
const scalesOf = (element: Element, drawn: DOMRect): Point =>
  element instanceof HTMLElement
    ? {
        x: scaleOf(drawn.width, element.offsetWidth),
        y: scaleOf(drawn.height, element.offsetHeight),
      }
    : { x: 1, y: 1 };

/** The size layout gave the element. */
const sizeOf = (element: Element): Size => {
  const drawn = element.getBoundingClientRect();
  const scale = scalesOf(element, drawn);

  return { height: drawn.height / scale.y, width: drawn.width / scale.x };
};

/**
 * Where each child sits from the element's border box and its own scroll, so scrolling or moving
 * the element as a whole never makes a place stale.
 */
const placesIn = <Child extends Element>(
  element: Element,
  children: Iterable<Child>
) => {
  const origin = element.getBoundingClientRect();
  const scale = scalesOf(element, origin);
  const places = new Map<Child, Place>();

  for (const child of children) {
    const { height, left, top, width } = child.getBoundingClientRect();

    places.set(child, {
      height: height / scale.y,
      width: width / scale.x,
      x: (left - origin.left) / scale.x + element.scrollLeft,
      y: (top - origin.top) / scale.y + element.scrollTop,
    });
  }

  return places;
};

/** Whether any of a place inside the element shows in the window. */
const isOnScreen = (element: Element, { height, width, x, y }: Place) => {
  const origin = element.getBoundingClientRect();
  const scale = scalesOf(element, origin);
  const left = origin.left + (x - element.scrollLeft) * scale.x;
  const top = origin.top + (y - element.scrollTop) * scale.y;

  return (
    top + height * scale.y > 0 &&
    left + width * scale.x > 0 &&
    top < window.innerHeight &&
    left < window.innerWidth
  );
};

const isRtl = (element: Element) =>
  getComputedStyle(element).direction === "rtl";

/** The element's margins now, animations included, on the sides that hold a size. */
const marginsOf = (element: Element) => {
  const style = getComputedStyle(element);

  return {
    blockEnd: pixels(style.marginBlockEnd),
    inlineEnd: pixels(style.marginInlineEnd),
    inlineStart: pixels(style.marginInlineStart),
  };
};

/** How far the element's `translate` moves it now, animations included. */
const translateOf = (element: Element): Point => {
  const [x = "", y = ""] = getComputedStyle(element).translate.split(" ");

  return { x: pixels(x), y: pixels(y) };
};

/**
 * Whether the element's inline end stays put as its width changes by `by`, and its start is what
 * moves, as for filters after a search field that takes the rest of the row. No style tells, so
 * this holds the old width at the start for a moment, unpainted, and sees whether the end moves.
 */
const keepsInlineEnd = (element: Element, by: number) => {
  if (!differs(by, 0)) {
    return false;
  }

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
  return !differs(held.end, settled.end) && !differs(held.width, settled.width);
};

export {
  differs,
  isOnScreen,
  isRtl,
  keepsInlineEnd,
  marginsOf,
  placesIn,
  sizeOf,
  translateOf,
};

export type { Place, Point, Size };
