import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { useStableCallback } from "@base-ui/utils/useStableCallback";
import { useTimeout } from "@base-ui/utils/useTimeout";
import {
  isHotkeySequence,
  parseHotkey,
  resolveHotkeys,
  useDefaultHotkeysOptions,
  useFormatForAria,
  useHotkey,
} from "@tanstack/react-hotkeys";
import type {
  HotkeyPlatform,
  RegisterableHotkey,
} from "@tanstack/react-hotkeys";
import type { AnyRouter, RegisteredRouter } from "@tanstack/react-router";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import { buttonVariants } from "@effect-directory/ui/lib/classes/button";
import { statefulIconStateClassNames } from "@effect-directory/ui/lib/classes/stateful-icon";
import { ButtonGroupSizeContext } from "@effect-directory/ui/lib/button-group-size";
import { skeletonBlock } from "@effect-directory/ui/lib/skeleton-hints";
import { useControllableState } from "@effect-directory/ui/lib/use-controllable-state";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Icon } from "@effect-directory/ui/components/icon";
import { Kbd, KbdHint } from "@effect-directory/ui/components/kbd";
import { hasLinkTarget, TargetLink } from "@effect-directory/ui/components/link";
import type {
  AnyLinkTargetProps,
  HrefTargetProps,
  LinkTargetProps,
  NoTargetProps,
} from "@effect-directory/ui/components/link";
import { Spinner } from "@effect-directory/ui/components/spinner";

type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>;

/* Spinners follow the control's icon size rather than the control height. */
const spinnerSizes = {
  default: "sm",
  icon: "sm",
  "icon-lg": "default",
  "icon-sm": "xs",
  "icon-xs": "xs",
  lg: "default",
  sm: "xs",
  xs: "xs",
} as const satisfies Record<
  ButtonSize,
  NonNullable<React.ComponentProps<typeof Spinner>["size"]>
>;

const ButtonHotkeyContext = React.createContext<RegisterableHotkey | undefined>(
  undefined
);

interface ButtonOwnProps extends VariantProps<typeof buttonVariants> {
  /**
   * A shortcut that clicks the button while it is mounted, enabled and not busy. A `KbdHint`
   * badge reveals it above the button, unless a `ButtonShortcut` already labels it. Sets `aria-keyshortcuts` while the
   * shortcut can fire.
   */
  hotkey?: RegisterableHotkey;
  /** Where the hotkey badge portals, such as a fullscreen element. Defaults to the body. */
  hotkeyContainer?: React.ComponentProps<typeof KbdHint>["container"];
}

/** The phase of a button's action. */
type ButtonState = "idle" | "loading" | "success" | "error";

type ButtonClickEvent = Parameters<
  NonNullable<ButtonPrimitive.Props["onClick"]>
>[0];

interface ButtonFeedbackProps {
  /**
   * Runs the action. Return its promise and the button shows loading, then success or error, in
   * place of the label. Return nothing when something else, such as the router, shows the result.
   */
  // oxlint-disable-next-line anti-slop/no-unknown-returns -- any handler is accepted; the button only checks whether the result is a thenable.
  onClick?: (event: ButtonClickEvent) => unknown;
  /**
   * The phase, for an action whose owner lives above the button, such as a form. The button
   * shows it as given and still reports a rejected click promise.
   */
  state?: ButtonState;
  /** Called with each phase change, and with `"idle"` when a result has been shown long enough. */
  onStateChange?: (state: ButtonState) => void;
  /**
   * Receives the reason a returned promise rejected. Without it, the reason goes to
   * `reportError`, so global error handlers still see it.
   */
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- the rejection reason of the caller's own promise goes back to the caller unchanged; the button never reads it.
  onActionError?: (reason: unknown) => void;
  /** Shown beside the spinner and announced while loading. Announced as "Loading" by default. */
  loadingLabel?: string;
  /** Shown beside the check and announced on success. Announced as "Success" by default. */
  successLabel?: string;
  /** Shown beside the error icon and announced on failure. Announced as "Failed" by default. */
  errorLabel?: string;
  /** How long success shows before the button returns to idle, in milliseconds. @default 1500 */
  successDuration?: number;
  /** How long an error shows before the button returns to idle, in milliseconds. @default 3000 */
  errorDuration?: number;
}

type ButtonProps = Omit<ButtonPrimitive.Props, "onClick"> &
  NoTargetProps &
  ButtonOwnProps &
  ButtonFeedbackProps;

// A link styled as a button. Its children are plain content, so the hotkey badge can follow.
type ButtonLinkProps = (AnyLinkTargetProps | HrefTargetProps) &
  ButtonOwnProps & { children?: React.ReactNode };

const hotkeyClassName =
  "relative has-data-[slot=button-shortcut]:*:data-[slot=kbd-hint-anchor]:hidden";

type HotkeyAttributes = Pick<React.AriaAttributes, "aria-keyshortcuts">;

interface HotkeyScopeProps<Element extends HTMLElement> {
  hotkey: RegisterableHotkey | undefined;
  enabled: boolean;
  name: string | undefined;
  forwardedRef: React.Ref<Element> | undefined;
  ariaKeyShortcuts: string | undefined;
  children: (
    binding: HotkeyAttributes & { ref: React.Ref<Element> }
  ) => React.ReactElement;
}

// Select all, copy, paste, cut, redo and undo, which text fields handle themselves.
const editingKeys = new Set(["A", "C", "V", "X", "Y", "Z"]);

/* Whether every binding is a Ctrl or Cmd chord that would reach the browser, such as Save on
   Mod+S, and is not one a text field needs. */
const reservesBrowserKey = (
  hotkey: RegisterableHotkey | undefined,
  platform: HotkeyPlatform | undefined
) =>
  resolveHotkeys(hotkey, platform).every((binding) => {
    if (isHotkeySequence(binding)) {
      return false;
    }

    const { code, ctrl, key, meta } = parseHotkey(binding, platform);
    const pressed = code === undefined ? key : code.replace("Key", "");

    return (ctrl || meta) && !editingKeys.has(pressed);
  });

/* Clicks the element on its hotkey while it is enabled, which runs its onClick, submits its form
   or follows its link. While it cannot, its Ctrl or Cmd shortcut still does not reach the
   browser. The registration is named for devtools and shortcut lists. Only an element
   given `hotkey` renders this, so the others never re-render for shortcuts. */
const HotkeyScope = <Element extends HTMLElement>({
  hotkey,
  enabled,
  name,
  forwardedRef,
  ariaKeyShortcuts,
  children,
}: HotkeyScopeProps<Element>) => {
  const element = React.useRef<Element>(null);
  const formatForAria = useFormatForAria();
  const { platform } = useDefaultHotkeysOptions();

  useHotkey(
    hotkey,
    () => {
      element.current?.click();
    },
    {
      enabled,
      meta: name === undefined ? undefined : { name },
      preventDefault: reservesBrowserKey(hotkey, platform) ? "always" : true,
    }
  );

  return (
    <ButtonHotkeyContext.Provider value={hotkey}>
      {children({
        // The formatter omits a shortcut that cannot fire, such as this one while disabled.
        "aria-keyshortcuts": ariaKeyShortcuts ?? formatForAria(hotkey),
        ref: useMergedRefs(forwardedRef, element),
      })}
    </ButtonHotkeyContext.Provider>
  );
};

// Testing the prop's presence keeps the element mounted while its value comes and goes.
const isBound = (props: ButtonOwnProps) => "hotkey" in props;

/**
 * A link that looks like a button. It keeps the link role, which a Base UI `Button` would
 * replace with `role="button"`.
 */
const ButtonLink = (props: ButtonLinkProps) => {
  const {
    className,
    hotkey,
    hotkeyContainer,
    variant = "default",
    size: itemSize,
    children,
    "aria-keyshortcuts": ariaKeyShortcuts,
    ref,
    ...target
  } = props;

  const size = useButtonSize(itemSize);

  const link = (binding?: HotkeyAttributes) => (
    <TargetLink
      data-slot="button"
      data-size={size}
      data-variant={variant}
      className={cn(
        buttonVariants({ size, variant }),
        hotkey !== undefined && hotkeyClassName,
        className
      )}
      {...target}
      aria-keyshortcuts={ariaKeyShortcuts}
      ref={ref}
      {...binding}
    >
      {children}
      {hotkey !== undefined && (
        <KbdHint hotkey={hotkey} container={hotkeyContainer} />
      )}
    </TargetLink>
  );

  return isBound(props) ? (
    <HotkeyScope
      hotkey={hotkey}
      enabled={!("disabled" in props && props.disabled === true)}
      name={props["aria-label"] ?? props.title}
      forwardedRef={ref}
      ariaKeyShortcuts={ariaKeyShortcuts}
    >
      {link}
    </HotkeyScope>
  ) : (
    link()
  );
};

const useButtonSize = (size: ButtonOwnProps["size"]) => {
  const inherited = React.useContext(ButtonGroupSizeContext);

  return size === undefined ? (inherited ?? "default") : size;
};

// A thenable is identified by its callable `then`, the Promises/A+ contract, which also accepts
// promises from other realms that `instanceof Promise` would miss.
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- a click handler may return anything; only a thenable matters.
const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  value !== null &&
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- see above: the `then` method is the contract.
  typeof value === "object" &&
  "then" in value &&
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- see above.
  typeof value.then === "function";

/*
 * Runs the click and follows a returned promise.
 *
 * Uncontrolled, the button owns the phase: loading while the promise is pending, then success or
 * error, then idle after the result's duration. It ignores clicks while loading and on success.
 * Controlled, it shows `state` as given, only reports a rejection, and asks for idle through
 * `onStateChange` once a result has shown long enough.
 */
const useButtonAction = ({
  state: stateProp,
  onStateChange,
  onClick,
  onActionError,
  successDuration = 1500,
  errorDuration = 3000,
}: Pick<
  ButtonProps,
  | "errorDuration"
  | "onActionError"
  | "onClick"
  | "onStateChange"
  | "state"
  | "successDuration"
>) => {
  const controlled = stateProp !== undefined;

  const [state, changeState] = useControllableState<ButtonState>(
    stateProp,
    "idle",
    onStateChange
  );

  // Held from the click until its promise settles, before React has re-rendered.
  const running = React.useRef(false);
  // Read when the promise settles, which may follow a re-render or unmount.
  const enter = useStableCallback(changeState);

  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- the rejection goes back to the caller unchanged.
  const report = useStableCallback((reason: unknown) => {
    (onActionError ?? reportError)(reason);
  });

  const reset = React.useEffectEvent(() => {
    changeState("idle");
  });

  const timer = useTimeout();
  const result = state === "success" || state === "error" ? state : undefined;
  const resets = !controlled || onStateChange !== undefined;

  React.useEffect(() => {
    if (result !== undefined && resets) {
      timer.start(
        result === "success" ? successDuration : errorDuration,
        reset
      );
    }

    return timer.clear;
  }, [errorDuration, resets, result, successDuration, timer]);

  // The rejection is reported before the phase changes, so a throwing observer cannot hide it.
  const follow = async (operation: PromiseLike<unknown>) => {
    let failed = false;

    try {
      await operation;
    } catch (error) {
      failed = true;
      report(error);
    }

    running.current = false;

    if (!controlled) {
      enter(failed ? "error" : "success");
    }
  };

  const locked = state === "loading" || (!controlled && state === "success");

  const handleClick = (event: ButtonClickEvent) => {
    if (locked || running.current) {
      event.preventDefault();

      return;
    }

    // Held before the handler runs, so a click it causes cannot start a second operation.
    running.current = !controlled;
    let operation: unknown;

    try {
      operation = onClick?.(event);
    } catch (error) {
      running.current = false;
      throw error;
    }

    if (!isThenable(operation)) {
      running.current = false;

      return;
    }

    if (!controlled) {
      enter("loading");
    }

    void follow(operation);
  };

  return {
    handleClick,
    state,
    locked,
    // A button that can run an action reserves room for its results from the first paint.
    shown: controlled || onClick !== undefined,
  };
};

const resultIcons = {
  error: <Icon name="alert-01" className="text-error" />,
  success: <Icon name="check" />,
};

const announcements = {
  error: "Failed",
  loading: "Loading",
  success: "Success",
} as const;

const results = ["loading", "success", "error"] as const;

/*
 * The label and the three results stack in one grid cell, so the button keeps the widest one's
 * width. The grid fills the button and passes its distribution on, so a caller's justify-*, gap
 * and growing children lay out the label as if it were the button's own; results sit centered.
 */
const feedbackGridClassName =
  "grid min-w-0 grow grid-cols-[minmax(0,1fr)] items-center [justify-content:inherit] justify-items-center gap-[inherit] *:col-start-1 *:row-start-1 *:flex *:min-w-0 *:items-center *:gap-[inherit] *:pointer-events-none";

/* A text label slides out as the result slides in. An icon button swaps glyphs in place with
   StatefulIcon's morph, so its icon changes the way other stateful icons do. */
const textMotion =
  "transition-[opacity,translate] duration-150 motion-reduce:translate-y-0 motion-reduce:transition-none";

const iconMotion =
  "transition-[scale,opacity] duration-ui ease-ui-out motion-reduce:transition-none";

const textPosition = (phase: ButtonState, state: ButtonState) => {
  if (phase === state) {
    return "translate-y-0 opacity-100";
  }

  return phase === "idle"
    ? "-translate-y-1 opacity-0"
    : "translate-y-1 opacity-0";
};

const layerClassName = (
  phase: ButtonState,
  state: ButtonState,
  iconOnly: boolean
) =>
  cn(
    // The label spans the button with its distribution; results sit centered over it.
    phase === "idle"
      ? "[justify-content:inherit] justify-self-stretch"
      : "justify-center",
    iconOnly
      ? [
          iconMotion,
          statefulIconStateClassNames[phase === state ? "active" : "inactive"],
        ]
      : [textMotion, textPosition(phase, state)]
  );

const ButtonAction = (props: ButtonProps) => {
  const {
    children,
    className,
    disabled,
    focusableWhenDisabled,
    hotkey,
    hotkeyContainer,
    variant = "default",
    size: itemSize,
    state: stateProp,
    onStateChange,
    onClick,
    onActionError,
    successDuration,
    errorDuration,
    loadingLabel,
    successLabel,
    errorLabel,
    "aria-busy": ariaBusy,
    "aria-labelledby": ariaLabelledBy,
    "aria-keyshortcuts": ariaKeyShortcuts,
    ref,
    ...rest
  } = props;

  const action = useButtonAction({
    errorDuration,
    onActionError,
    onClick,
    onStateChange,
    successDuration,
    state: stateProp,
  });

  const size = useButtonSize(itemSize);
  const iconOnly = size?.startsWith("icon") ?? false;
  const labelId = React.useId();
  const { state } = action;

  const labels = {
    error: errorLabel,
    loading: loadingLabel,
    success: successLabel,
  };

  const blocked = disabled === true || action.locked;

  const button = (binding?: HotkeyAttributes) => (
    <ButtonPrimitive
      data-slot="button"
      {...skeletonBlock}
      data-size={size}
      data-variant={variant}
      data-button-state={action.shown ? state : undefined}
      // While a result shows, the idle label keeps naming the button.
      aria-labelledby={
        ariaLabelledBy ??
        (state === "idle" || rest["aria-label"] !== undefined
          ? undefined
          : labelId)
      }
      aria-busy={state === "loading" || ariaBusy === true}
      className={cn(
        buttonVariants({ size, variant }),
        // KbdHint hides its badge when Base UI marks the anchor hidden.
        hotkey !== undefined && hotkeyClassName,
        className
      )}
      {...rest}
      aria-keyshortcuts={ariaKeyShortcuts}
      ref={ref}
      {...binding}
      disabled={blocked}
      focusableWhenDisabled={action.locked || focusableWhenDisabled === true}
      onClick={action.handleClick}
    >
      {action.shown ? (
        <>
          <span className={feedbackGridClassName}>
            <span
              id={labelId}
              className={layerClassName("idle", state, iconOnly)}
            >
              {children}
            </span>
            {results.map((phase) => (
              <span
                key={phase}
                aria-hidden
                className={layerClassName(phase, state, iconOnly)}
              >
                {phase === "loading" ? (
                  <Spinner
                    size={size === null ? "default" : spinnerSizes[size]}
                  />
                ) : (
                  resultIcons[phase]
                )}
                {/* Icon buttons only announce their labels. */}
                {!iconOnly && labels[phase]}
              </span>
            ))}
          </span>
          <output className="sr-only">
            {state === "idle" ? "" : (labels[state] ?? announcements[state])}
          </output>
        </>
      ) : (
        children
      )}
      {hotkey !== undefined && (
        <KbdHint hotkey={hotkey} container={hotkeyContainer} />
      )}
    </ButtonPrimitive>
  );

  return isBound(props) ? (
    <HotkeyScope
      hotkey={hotkey}
      enabled={!blocked}
      name={rest["aria-label"] ?? rest.title}
      forwardedRef={ref}
      ariaKeyShortcuts={ariaKeyShortcuts}
    >
      {button}
    </HotkeyScope>
  ) : (
    button()
  );
};

/**
 * A button. When `onClick` returns a promise, the spinner, check or error icon replace the label
 * in place, so the button keeps its width, and one polite status announces each change. Pass
 * `state` when the action's owner, such as a form, lives above the button.
 *
 * Given Router's link options it is a link that looks like a button: `to` names a route, which
 * preloads ahead of the click, and `href` a fully built or external URL.
 */
function Button<
  TRouter extends AnyRouter = RegisteredRouter,
  const TFrom extends string = string,
  const TTo extends string | undefined = undefined,
  const TMaskFrom extends string = TFrom,
  const TMaskTo extends string = "",
>(
  props: (
    | (LinkTargetProps<TRouter, TFrom, TTo, TMaskFrom, TMaskTo> & {
        to: string;
      })
    | HrefTargetProps
  ) &
    ButtonOwnProps & { children?: React.ReactNode }
): React.ReactElement;

// The button signature comes last, so `ComponentProps<typeof Button>` reads a button's props.
function Button(props: ButtonProps): React.ReactElement;

function Button(props: ButtonProps | ButtonLinkProps) {
  return hasLinkTarget(props) ? (
    <ButtonLink {...props} />
  ) : (
    <ButtonAction {...props} />
  );
}

/*
 * The key is 0.25rem shorter than the button above and below (0.1875rem at `xs`), and the margin
 * leaves the same space at the button's end, with concentric corners. A fixed height, since the text's line is taller than
 * a small key.
 */
/** Labels a shortcut inside a button. Without `hotkey`, it labels the hotkey of its button. */
const ButtonShortcut = ({
  className,
  hotkey,
  ...props
}: React.ComponentProps<typeof Kbd>) => {
  const buttonHotkey = React.useContext(ButtonHotkeyContext);

  return (
    <span
      data-slot="button-shortcut"
      className="ms-1 -me-1.25 inline-flex shrink-0 group-data-[size=xs]/button:ms-0.5 group-data-[size=xs]/button:-me-1"
    >
      <Kbd
        aria-hidden
        hotkey={hotkey ?? buttonHotkey}
        className={cn(
          "group-data-[size=sm]/button:h-4 group-data-[size=sm]/button:min-h-0 group-data-[size=sm]/button:min-w-4 group-data-[size=sm]/button:rounded-inset-6",
          "group-data-[size=xs]/button:h-3.5 group-data-[size=xs]/button:min-h-0 group-data-[size=xs]/button:min-w-3.5 group-data-[size=xs]/button:rounded-inset-5 group-data-[size=xs]/button:px-0.75",
          className
        )}
        {...props}
      />
    </span>
  );
};

export { Button, ButtonShortcut };

export type { ButtonProps, ButtonState };
