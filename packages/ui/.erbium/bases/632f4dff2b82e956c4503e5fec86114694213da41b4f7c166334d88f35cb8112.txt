import { createCn } from "cn/config";
import type { CSSProperties } from "react";

const anySurfaceColor = () => true;

// Nested corner insets from sizing.css: rounded-inset-3.
const insetRadius = (value: string) => /^inset-\d+$/u.test(value);

// Gap steps from sizing.css.
const spaceSteps = ["joined", "tight", "related", "group", "section", "page"];

/**
 * Surface roles are registered as one class group so `cn` keeps only the last
 * role: `cn("surface-control", "surface-fill-primary")` yields the fill.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "control-geometry": [
        "control-size",
        "control-size-sm",
        "control-size-xs",
        "control-size-lg",
      ],
      "font-size": [
        {
          text: [
            "control",
            "control-sm",
            "metadata",
            "code-block",
            "inline-code",
            "field",
            "editable",
            "display",
            "title",
            "subtitle",
            "body",
            "caption",
          ],
        },
      ],
      // BorderBeam hues: a later `border-beam-*` replaces an earlier one, never a border colour.
      "border-beam": [{ "border-beam": [anySurfaceColor] }],
      // Motion tokens from theme.css, so a later `duration-*` or `ease-*` replaces an earlier one.
      duration: [{ duration: ["ui-fast", "ui", "ui-slow", "panel", "drawer"] }],
      ease: [{ ease: ["ui-out", "ui-move", "ui-drawer"] }],
      // The gap scale from sizing.css, so a later step replaces an earlier one.
      gap: [{ gap: spaceSteps }],
      "gap-x": [{ "gap-x": spaceSteps }],
      "gap-y": [{ "gap-y": spaceSteps }],
      // Minimum heights from sizing.css, so a later `min-h-*` replaces them.
      "min-h": [
        {
          "min-h": ["control-xs", "control-sm", "control", "control-lg", "row"],
        },
        "segmented-size",
      ],
      p: [{ p: ["panel", "panel-sm"] }],
      px: [{ px: ["panel", "related", "control-inset"] }],
      py: [{ py: ["panel", "related", "tight"] }],
      "ring-w": [{ ring: ["control"] }],
      rounded: [{ rounded: ["avatar", "button-xs", "button-sm", insetRadius] }],
      "rounded-s": [{ "rounded-s": [insetRadius] }],
      "rounded-e": [{ "rounded-e": [insetRadius] }],
      shadow: [{ shadow: ["sidebar-outline", "sidebar-outline-hover"] }],
      surface: [
        {
          "control-geometry": [
            "control-size",
            "control-size-sm",
            "control-size-xs",
            "control-size-lg",
          ],
          surface: [
            "panel",
            "control",
            "field",
            "overlay",
            "modal",
            "flat",
            "frame",
            "well",
            "knob",
            {
              fill: [anySurfaceColor],
              ghost: [anySurfaceColor],
              tag: [anySurfaceColor],
              tint: [anySurfaceColor],
            },
          ],
        },
      ],
      transition: [
        {
          transition: [
            "button",
            "conceal",
            "field",
            "sidebar-size",
            "slide-out",
            "step",
          ],
        },
      ],
    },
  },
});

/** CSS custom properties keyed by name, e.g. `{ "--ratio": 1.5 }`. */
export type CSSVariables<Value = string | number> = Partial<
  Record<`--${string}`, Value | undefined>
>;

/**
 * Inline `style` that also accepts CSS custom properties. React's `CSSProperties`
 * omits them, and this type is assignable to it, so annotating a constant replaces
 * an `as CSSProperties` cast. Annotate a constant rather than using `satisfies`:
 * an inline literal still fails React's excess-property check.
 */
export type CSSVariableStyle = CSSProperties & CSSVariables;
