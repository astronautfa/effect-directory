import { prefersReducedMotion } from "@erbium-ui/react/reduced-motion";

/** The motion tokens of theme.css, for animations that run from a script. */
interface Motion {
  /** Times in milliseconds, each named after its `--transition-duration-*`. */
  duration: {
    drawer: number;
    slow: number;
    fast: number;
  };
  /** Curves, each named after its `--ease-ui-*`. */
  ease: {
    /** Surfaces: quick to answer, with a long, soft landing. */
    drawer: string;
    /** Moving on screen: accelerates and settles, like anything with mass. */
    move: string;
    /** Entering and leaving: starts fast, so the change answers at once. */
    out: string;
  };
}

let motion: Motion | undefined;

const milliseconds = (value: string, fallback: number) => {
  const amount = Number(value.replace(/m?s$/u, ""));

  if (value === "" || Number.isNaN(amount)) {
    return fallback;
  }

  return value.endsWith("ms") ? amount : amount * 1000;
};

/** Reads the tokens once. The fallbacks repeat them for a page that does not emit them. */
const readMotion = (): Motion => {
  if (!motion) {
    const style = getComputedStyle(document.documentElement);
    const token = (name: string) => style.getPropertyValue(name).trim();

    const duration = (name: string, fallback: number) =>
      milliseconds(token(`--transition-duration-${name}`), fallback);

    motion = {
      duration: {
        drawer: duration("drawer", 450),
        fast: duration("ui-fast", 120),
        slow: duration("ui-slow", 240),
      },
      ease: {
        drawer: token("--ease-ui-drawer") || "cubic-bezier(0.32, 0.72, 0, 1)",
        move: token("--ease-ui-move") || "cubic-bezier(0.77, 0, 0.175, 1)",
        out: token("--ease-ui-out") || "cubic-bezier(0.23, 1, 0.32, 1)",
      },
    };
  }

  return motion;
};

/**
 * Whether a change to the element should show no motion at all: nobody sees a hidden tab, and in a
 * region marked `aria-busy` a skeleton owns the reveal.
 */
const isStill = (element: Element) =>
  document.visibilityState === "hidden" ||
  element.closest("[aria-busy='true']") !== null;

/** Whether the person asked for less motion, in the element's own window. */
const isReduced = (element: Element) =>
  prefersReducedMotion(element.ownerDocument.defaultView);

export { isReduced, isStill, readMotion };

export type { Motion };
