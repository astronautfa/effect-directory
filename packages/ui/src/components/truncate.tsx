import {
  splitMiddle,
  Truncate as TruncatePrimitive,
} from "@erbium-ui/react/truncate";
import type { TruncateRootProps } from "@erbium-ui/react/truncate";
import * as React from "react";

import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@effect-directory/ui/components/tooltip";

type TruncateVariant = "ellipsis" | "fade";

type TruncateTooltip = boolean | React.ComponentProps<typeof TooltipContent>;

interface TruncateOwnProps {
  /**
   * How the cut looks: an ellipsis, or a fade at the inline end that leaves room for trailing
   * controls such as a row's menu.
   */
  variant?: TruncateVariant | undefined;
  /**
   * Shows the whole text in a tooltip while it is cut off. Pass tooltip content props, such as
   * `side`, to place it.
   */
  tooltip?: TruncateTooltip | undefined;
}

/** Inline style with the line count for multi-line clamps. */
type LinesStyle = React.CSSProperties & Record<"--truncate-lines", number>;

/** How one line ends. The fade shows only once the text is measured as cut off. */
const lineEndClasses: Record<TruncateVariant, string> = {
  ellipsis: "text-ellipsis",
  fade: "data-truncated:truncate-fade",
};

/**
 * Several lines. `line-clamp` always draws an ellipsis, so the fade clamps by height and fades
 * the last line instead.
 */
const multiLineClasses: Record<TruncateVariant, string> = {
  ellipsis: "line-clamp-(--truncate-lines)",
  fade: "max-h-[calc(var(--truncate-lines)*1lh)] overflow-hidden data-truncated:truncate-fade-lines",
};

/** Whether the text is cut off, and the handler that keeps it current and reports changes. */
const useTruncated = (
  onTruncatedChange: ((truncated: boolean) => void) | undefined
) => {
  const [truncated, setTruncated] = React.useState(false);

  const handleTruncatedChange = (next: boolean) => {
    setTruncated(next);
    onTruncatedChange?.(next);
  };

  return [truncated, handleTruncatedChange] as const;
};

/** Wraps `trigger` in a tooltip with the whole text, enabled only while the text is cut off. */
const withTooltip = (
  trigger: React.ReactElement,
  tooltip: TruncateTooltip | undefined,
  truncated: boolean,
  text: React.ReactNode
) => {
  if (tooltip === undefined || tooltip === false) {
    return trigger;
  }

  const { children = text, ...contentProps } = tooltip === true ? {} : tooltip;

  return (
    <Tooltip disabled={!truncated}>
      <TooltipTrigger render={trigger} />
      <TooltipContent {...contentProps}>{children}</TooltipContent>
    </Tooltip>
  );
};

interface TruncateProps
  extends Omit<TruncateRootProps, "className">, TruncateOwnProps {
  className?: string | undefined;
  /** How many lines show before the text is cut. */
  lines?: number | undefined;
}

/**
 * Text cut off at its end when it runs out of room, with an ellipsis or a fade. The whole text
 * stays in the page for screen readers, find in page and copying. It needs a bounded width, as
 * a flex child with `min-w-0` or a block in a sized container has.
 */
const Truncate = ({
  className,
  children,
  lines = 1,
  onTruncatedChange,
  style,
  tooltip,
  variant = "ellipsis",
  ...props
}: TruncateProps) => {
  const [truncated, handleTruncatedChange] = useTruncated(onTruncatedChange);
  const multiLine = lines > 1;

  const linesStyle: LinesStyle | undefined = multiLine
    ? { ...style, "--truncate-lines": lines }
    : undefined;

  const root = (
    <TruncatePrimitive.Root
      data-slot="truncate"
      data-variant={variant}
      className={cn(
        "block min-w-0",
        multiLine
          ? multiLineClasses[variant]
          : ["overflow-hidden whitespace-nowrap", lineEndClasses[variant]],
        className
      )}
      style={linesStyle ?? style}
      onTruncatedChange={handleTruncatedChange}
      {...props}
    >
      {children}
    </TruncatePrimitive.Root>
  );

  return withTooltip(root, tooltip, truncated, children);
};

interface TruncateMiddleProps
  extends Omit<React.ComponentProps<"span">, "children">, TruncateOwnProps {
  /** The text, such as a file name or an identifier. */
  text: string;
  /**
   * How many characters always show at the end. Defaults to a file name's extension and the 5
   * characters before it, or the last 8 characters of other text.
   */
  end?: number | undefined;
  /** Called when the text starts or stops being cut off. */
  onTruncatedChange?: ((truncated: boolean) => void) | undefined;
}

/**
 * One line cut in its middle, so the end that tells names apart stays: `quarterly-rep…final.pdf`.
 * The end keeps a set number of characters, so it never moves as the width changes.
 */
const TruncateMiddle = ({
  className,
  end,
  onTruncatedChange,
  text,
  tooltip,
  variant = "ellipsis",
  ...props
}: TruncateMiddleProps) => {
  const [truncated, handleTruncatedChange] = useTruncated(onTruncatedChange);
  const parts = splitMiddle(text, { end });

  const root = (
    <span
      data-slot="truncate-middle"
      data-variant={variant}
      data-truncated={truncated ? "" : undefined}
      className={cn("flex min-w-0", className)}
      {...props}
    >
      {/* `whitespace-pre` keeps a space at the cut, where `nowrap` would collapse it. */}
      <TruncatePrimitive.Root
        className={cn(
          "min-w-0 overflow-hidden whitespace-pre",
          lineEndClasses[variant]
        )}
        onTruncatedChange={handleTruncatedChange}
      >
        {parts.start}
      </TruncatePrimitive.Root>
      <span className="shrink-0 whitespace-pre">{parts.end}</span>
    </span>
  );

  return withTooltip(root, tooltip, truncated, text);
};

export { Truncate, TruncateMiddle };

export type { TruncateMiddleProps, TruncateProps, TruncateVariant };
