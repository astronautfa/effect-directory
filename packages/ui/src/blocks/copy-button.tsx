import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { useEffect, useMemo, useRef } from "react";
import type { ComponentProps } from "react";

import { Button } from "@effect-directory/ui/components/button";
import type { ButtonProps, ButtonState } from "@effect-directory/ui/components/button";
import { Icon } from "@effect-directory/ui/components/icon";
import { MenuItem } from "@effect-directory/ui/components/menu";
import { toast } from "@effect-directory/ui/components/toast";
import { useCopyToClipboard } from "@effect-directory/ui/hooks/use-copy-to-clipboard";
import type {
  CopyToClipboardOptions,
  CopyToClipboardValue,
} from "@effect-directory/ui/hooks/use-copy-to-clipboard";
import { createCopyToClipboard } from "@effect-directory/ui/lib/copy-to-clipboard";

interface CopyButtonState {
  copied: boolean;
  pending: boolean;
  status: "idle" | "copied" | "error";
  revision: number;
}

type CopyButtonProps = Omit<
  ComponentProps<"button">,
  "onCopy" | "onError" | "value"
> &
  Pick<
    ButtonProps,
    | "variant"
    | "size"
    | "focusableWhenDisabled"
    | "hotkey"
    | "successLabel"
    | "errorLabel"
  > & {
    /** Fetch content on demand while using the same pending, success and error lifecycle. */
    value: CopyToClipboardValue;
    /** How long the result shows, in milliseconds. Zero keeps it until the next copy. @default 2000 */
    timeout?: number;
    onCopied?: () => void;
    /** Receives a failed write. Without it, the error goes to `reportError`. */
    onError?: CopyToClipboardOptions["onError"];
    render?: useRender.RenderProp<CopyButtonState>;
  };

const buttonStates = {
  copied: "success",
  error: "error",
  idle: "idle",
} as const satisfies Record<CopyButtonState["status"], ButtonState>;

/**
 * Copies a value and shows the result through `Button`: a spinner while the value is fetched or
 * written, then a check or the error icon until `timeout` passes. Clicking during a result copies
 * again.
 */
const CopyButton = ({
  value,
  timeout,
  onCopied,
  onError,
  successLabel = "Copied",
  errorLabel = "Failed",
  render,
  children,
  onClick,
  ...props
}: CopyButtonProps) => {
  const clipboard = useCopyToClipboard({
    onCopy: onCopied,
    onError: onError ?? reportError,
    timeout,
  });

  const { isCopied, isPending, reset, revision, status } = clipboard;
  const iconOnly = children === null || children === undefined;
  // A new value clears the result shown for the old one.
  const previousValue = useRef(value);

  useEffect(() => {
    if (previousValue.current !== value) {
      previousValue.current = value;
      reset();
    }
  }, [value, reset]);

  const state = useMemo(
    () => ({ copied: isCopied, pending: isPending, revision, status }),
    [isCopied, isPending, revision, status]
  );

  // The clipboard owns the result and its timeout; the button only shows it.
  const phase = isPending ? "loading" : buttonStates[status];

  const defaultSize = iconOnly ? "icon" : "default";

  return useRender({
    defaultTagName: "button",
    props: {
      ...mergeProps<"button">(
        {
          "aria-label": iconOnly ? "Copy" : undefined,
          children: (
            <>
              <Icon name="copy" />
              {children}
            </>
          ),
          onClick(event) {
            if (!event.defaultPrevented) {
              void clipboard.copyToClipboard(value);
            }
          },
          type: "button",
        },
        { ...props, onClick }
      ),
      errorLabel,
      size: render ? props.size : (props.size ?? defaultSize),
      state: phase,
      successLabel,
      variant: render ? props.variant : (props.variant ?? "ghost"),
    },
    render: render ?? <Button />,
    state,
  });
};

type CopyMenuItemProps = Omit<
  ComponentProps<typeof MenuItem>,
  "onError" | "value"
> &
  Pick<CopyButtonProps, "onCopied" | "onError" | "value"> & {
    /** The toast title after a successful copy. @default "Copied" */
    successLabel?: string;
    /** The toast title after a failed copy. @default "Couldn’t copy" */
    errorLabel?: string;
  };

/**
 * A menu row that copies a value. The menu closes on select, so the result shows in a toast,
 * which needs a `Toaster`. The copy runs on its own, so it finishes after the menu unmounts.
 */
const CopyMenuItem = ({
  value,
  onCopied,
  onError,
  successLabel = "Copied",
  errorLabel = "Couldn’t copy",
  onClick,
  children,
  ...props
}: CopyMenuItemProps) => (
  <MenuItem
    {...props}
    onClick={(event) => {
      onClick?.(event);

      if (!event.defaultPrevented) {
        void createCopyToClipboard().copyToClipboard(value, {
          onCopy() {
            toast.add({ title: successLabel, type: "success" });
            onCopied?.();
          },
          onError(error) {
            toast.add({ title: errorLabel, type: "error" });
            (onError ?? reportError)(error);
          },
          timeout: 0,
        });
      }
    }}
  >
    <Icon name="copy" />
    {children}
  </MenuItem>
);

export { CopyButton, CopyMenuItem };

export type { CopyButtonProps, CopyButtonState, CopyMenuItemProps };
