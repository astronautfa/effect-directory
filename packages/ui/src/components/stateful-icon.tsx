import type { ReactNode } from "react";

import {
  checkboxCheckClassName,
  checkboxStateIconClassName,
  statefulIconClassName,
  statefulIconItemClassName,
  statefulIconStateClassNames,
} from "@effect-directory/ui/lib/classes/stateful-icon";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Icon } from "@effect-directory/ui/components/icon";

type StatefulIconProps<State extends string> = Omit<
  React.ComponentProps<"span">,
  "children"
> & {
  /** The key of the icon or content to show. */
  state: State;
  /** Content to render for each state, such as Hugeicons or a Spinner. */
  icons: Readonly<Record<State, ReactNode>>;
};

/**
 * Crossfades between caller-provided content when `state` changes. It is decorative, so name the
 * control around it.
 */
const StatefulIcon = <State extends string>({
  state,
  icons,
  className,
  ...props
}: StatefulIconProps<State>) => (
  <span
    aria-hidden="true"
    className={cn(statefulIconClassName, className)}
    data-slot="stateful-icon"
    data-state={state}
    {...props}
  >
    {Object.entries<ReactNode>(icons).map(([key, icon]) => {
      const active = key === state;

      return (
        <span
          className={cn(
            statefulIconItemClassName,
            statefulIconStateClassNames[active ? "active" : "inactive"]
          )}
          data-active={active}
          data-state={key}
          key={key}
        >
          {icon}
        </span>
      );
    })}
  </span>
);

type RotatingChevronProps = Omit<React.ComponentProps<typeof Icon>, "name"> & {
  /** Closed direction: down for content that expands below, inline-end for submenus. */
  direction?: "down" | "inline-end";
};

// Both turn half way while the trigger, marked `group/disclosure`, has `aria-expanded="true"`.
const chevrons = {
  down: {
    name: "chevron-down",
    rotation: "group-aria-expanded/disclosure:rotate-180",
  },
  "inline-end": {
    name: "chevron-right",
    rotation:
      "rtl:rotate-180 group-aria-expanded/disclosure:rotate-180 rtl:group-aria-expanded/disclosure:rotate-0",
  },
} as const;

/**
 * Chevron that turns while its disclosure trigger is open. The triggers in this library already
 * carry `group/disclosure`; add it to a custom trigger that sets `aria-expanded`.
 */
const RotatingChevron = ({
  direction = "down",
  className,
  ...props
}: RotatingChevronProps) => (
  <Icon
    name={chevrons[direction].name}
    aria-hidden="true"
    className={cn(
      "shrink-0 transition-[rotate] duration-ui ease-ui-move motion-reduce:transition-none",
      chevrons[direction].rotation,
      className
    )}
    data-slot="rotating-chevron"
    {...props}
  />
);

/** Shared draw-on check and mixed mark. Place inside a keepMounted indicator with group/check-indicator. */
const CheckboxStateIcon = ({ className }: { className?: string }) => (
  <span
    aria-hidden="true"
    data-slot="checkbox-state-icon"
    className={cn(checkboxStateIconClassName, className)}
  >
    {/* Dash properties inherit into the sprite, so the draw-on runs on the svg itself. */}
    <Icon name="check" aria-hidden="true" className={checkboxCheckClassName} />
    <Icon
      name="minus"
      aria-hidden="true"
      className="col-start-1 row-start-1 size-full opacity-0 transition-[opacity,stroke-dashoffset] duration-ui-fast [stroke-dasharray:24] [stroke-dashoffset:24] group-data-indeterminate/check-indicator:opacity-100 group-data-indeterminate/check-indicator:[stroke-dashoffset:0] motion-reduce:transition-none"
    />
  </span>
);

const themeIcons = {
  light: <Icon name="sun-03" />,
  dark: <Icon name="moon-02" />,
};

const ThemeIcon = ({ dark }: { dark: boolean | null }) => (
  <StatefulIcon
    state={dark === true ? "dark" : "light"}
    icons={themeIcons}
    data-theme-motion=""
    data-theme-icon-pending={dark === null ? "" : undefined}
  />
);

export { CheckboxStateIcon, RotatingChevron, StatefulIcon, ThemeIcon };

export type { RotatingChevronProps, StatefulIconProps };
