import { prefersReducedMotion } from "@erbium-ui/react/reduced-motion";
import * as React from "react";

import { readMotion } from "@effect-directory/ui/lib/motion";

const activeShakes = new WeakMap<Element, Animation>();

/**
 * Plays the error shake on an element without changing its validation state. It respects reduced
 * motion and mirrors in RTL. A call while the element is still shaking lets that shake finish, so
 * feedback that fires twice for one mistake reads as one shake.
 */
const shake = (element: Element | null) => {
  if (
    !element ||
    !("animate" in element) ||
    activeShakes.get(element)?.playState === "running" ||
    prefersReducedMotion(element.ownerDocument.defaultView)
  ) {
    return;
  }

  const easing = readMotion().ease.out;
  const direction = getComputedStyle(element).direction === "rtl" ? -1 : 1;

  activeShakes.set(
    element,
    element.animate(
      [
        { easing, offset: 0, translate: "0 0" },
        { easing, offset: 80 / 280, translate: `${6 * direction}px 0` },
        { easing, offset: 160 / 280, translate: `${-6 * direction}px 0` },
        { easing, offset: 220 / 280, translate: `${4 * direction}px 0` },
        { offset: 1, translate: "0 0" },
      ],
      { duration: 280 }
    )
  );
};

type ShakeTarget = Element | readonly Element[] | null | undefined;

/**
 * What a shake follows: a count, a status, or a fresh list, even an empty one, such as a refusal
 * that names no issue. `undefined`, `null`, and `false` mean none.
 */
type ShakeSignal = number | boolean | readonly unknown[] | null | undefined;

/**
 * Shakes what `target` returns each time `signal` changes to a value other than `undefined`,
 * `null`, or `false`: a submit count, an error status, a fresh list of issues or rejected items. The value at mount never shakes, so a remount replays nothing, and a signal that
 * returns to none shakes again only on its next value. `target` runs a frame after the change,
 * once the error it shakes for has rendered.
 */
const useShake = (signal: ShakeSignal, target: () => ShakeTarget) => {
  const previous = React.useRef(signal);

  const play = React.useEffectEvent(() => {
    const targets = target();

    for (const element of targets instanceof Element
      ? [targets]
      : (targets ?? [])) {
      shake(element);
    }
  });

  React.useEffect(() => {
    const last = previous.current;
    previous.current = signal;

    const changed =
      !Object.is(last, signal) &&
      signal !== undefined &&
      signal !== null &&
      signal !== false;

    const frame = changed ? requestAnimationFrame(play) : undefined;

    return () => {
      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }
    };
  }, [signal]);
};

export { shake, useShake };

export type { ShakeSignal, ShakeTarget };
