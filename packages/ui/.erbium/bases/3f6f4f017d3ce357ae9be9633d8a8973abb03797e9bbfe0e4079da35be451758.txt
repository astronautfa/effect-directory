import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field";
import { useTimeout } from "@base-ui/utils/useTimeout";
import { cva } from "class-variance-authority";
import * as React from "react";

import { fieldGroupVariants } from "@effect-directory/ui/lib/classes/input";
import { useReducedMotion } from "@effect-directory/ui/hooks/use-reduced-motion";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { FieldLabel } from "@effect-directory/ui/components/field";
import { Icon } from "@effect-directory/ui/components/icon";
import { TextMorph } from "@effect-directory/ui/components/text-morph";

/** Reasons that mean the person typed the text, so it must show as typed. */
const typedReasons = new Set<NumberFieldPrimitive.Root.ChangeEventReason>([
  "input-change",
  "input-clear",
  "input-paste",
]);

/** Keys Base UI turns into a new value rather than an edit of the text. */
const stepKeys = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
]);

interface Grouping {
  group: string;
  digits: string[];
  format: (digits: bigint) => string;
}

/** The locale's group separator and digits, and a formatter that groups whole numbers. */
const createGrouping = (
  locale: Intl.LocalesArgument,
  {
    notation,
    useGrouping,
  }: Pick<Intl.NumberFormatOptions, "notation" | "useGrouping">
): Grouping | null => {
  if (useGrouping === false || notation !== undefined) {
    return null;
  }

  const formatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
    useGrouping: useGrouping ?? true,
  });

  const group = formatter
    .formatToParts(1_234_567)
    .find((part) => part.type === "group")?.value;

  if (group === undefined || group === "") {
    return null;
  }

  const digits = Array.from({ length: 10 }, (_, digit) =>
    formatter.format(digit)
  );

  return { digits, group, format: (value) => formatter.format(value) };
};

/**
 * Regroups the integer digits of typed text, the way Base UI would on blur, and
 * keeps the caret after the same digit. Prefixes, suffixes, and the fraction are
 * left as typed. Returns null when there is nothing to change.
 */
const regroup = (text: string, caret: number, grouping: Grouping) => {
  /** The digit's value in the locale's or ASCII digits, or -1 for any other character. */
  const digitOf = (character: string) => {
    const localeDigit = grouping.digits.indexOf(character);

    if (localeDigit !== -1) {
      return localeDigit;
    }

    return "0123456789".includes(character) ? Number(character) : -1;
  };

  // String indices, so `start` and `end` line up with `slice` below.
  let start = 0;

  while (start < text.length && digitOf(text.charAt(start)) === -1) {
    start += 1;
  }

  if (start === text.length) {
    return null;
  }

  let end = start;

  while (
    end < text.length &&
    (digitOf(text.charAt(end)) !== -1 || text.charAt(end) === grouping.group)
  ) {
    end += 1;
  }

  // Character-wise string ops rather than `Array.from`: spreading or
  // converting a string is flagged by typescript/no-misused-spread.
  const digits = text
    .slice(start, end)
    .replaceAll(grouping.group, "")
    .replaceAll(/./gu, (character) => `${digitOf(character)}`);

  // A leading zero is mid-edit ("0.5", "05"); grouping would swallow it.
  if (digits.length > 1 && digits.startsWith("0")) {
    return null;
  }

  const next =
    text.slice(0, start) + grouping.format(BigInt(digits)) + text.slice(end);

  if (next === text) {
    return null;
  }

  // Count of non-grouping characters before the caret.
  const kept = text.slice(0, caret).replaceAll(grouping.group, "").length;

  let position = 0;

  for (let count = 0; position < next.length && count < kept; position += 1) {
    if (next.charAt(position) !== grouping.group) {
      count += 1;
    }
  }

  return { caret: position, text: next };
};

type NumberFieldSize = "sm" | "default" | "lg";

interface NumberFieldContextValue {
  fieldId: string;
  /** True while the person edits the text; their edits never animate. */
  typing: boolean;
  setTyping: (typing: boolean) => void;
  /** Morph values that change by stepping, scrubbing, or from outside. */
  animated: boolean;
  grouping: Grouping | null;
  size: NumberFieldSize;
}

const NumberFieldContext = React.createContext<NumberFieldContextValue | null>(
  null
);

const useNumberFieldContext = (part: string) => {
  const context = React.useContext(NumberFieldContext);

  if (!context) {
    throw new Error(`${part} must be used within NumberField.`);
  }

  return context;
};

type NumberFieldProps = NumberFieldPrimitive.Root.Props & {
  size?: NumberFieldSize;
  animated?: boolean;
  /** Regroup digits as they are typed, instead of only once the field blurs. */
  groupWhileTyping?: boolean;
};

const NumberField = ({
  id,
  className,
  size = "default",
  animated = true,
  groupWhileTyping = true,
  format,
  locale,
  onValueChange,
  ...props
}: NumberFieldProps) => {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;
  const [typing, setTyping] = React.useState(false);
  // `format` is usually an inline object, so key the grouping on the two options it reads.
  const notation = format?.notation;
  const useGrouping = format?.useGrouping;

  const grouping = React.useMemo(
    () =>
      groupWhileTyping
        ? createGrouping(locale, { notation, useGrouping })
        : null,
    [groupWhileTyping, locale, notation, useGrouping]
  );

  const context = React.useMemo(
    () => ({ animated, fieldId, grouping, setTyping, typing, size }),
    [fieldId, typing, animated, grouping, size]
  );

  return (
    <NumberFieldContext.Provider value={context}>
      <NumberFieldPrimitive.Root
        id={fieldId}
        data-slot="number-field"
        data-size={size}
        className={cn(
          "group/number-field flex w-full min-w-0 flex-col items-start gap-related",
          className
        )}
        format={format}
        locale={locale}
        onValueChange={(value, details) => {
          setTyping(typedReasons.has(details.reason));
          onValueChange?.(value, details);
        }}
        {...props}
      />
    </NumberFieldContext.Provider>
  );
};

const NumberFieldGroup = ({
  className,
  ...props
}: NumberFieldPrimitive.Group.Props) => {
  const { size } = useNumberFieldContext("NumberFieldGroup");

  return (
    <NumberFieldPrimitive.Group
      data-slot="number-field-group"
      className={cn(
        fieldGroupVariants({ size }),
        "relative flex w-full min-w-0 items-stretch rounded-lg surface-field text-field text-foreground tabular-nums transition-button duration-150 has-aria-invalid:surface-invalid motion-reduce:transition-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  );
};

const numberFieldStepperVariants = cva(
  "touch-target relative flex shrink-0 cursor-pointer items-center justify-center surface-flat text-muted-foreground transition-button duration-150 outline-none hover:text-foreground motion-reduce:transition-none data-disabled:pointer-events-none data-disabled:opacity-50",
  {
    defaultVariants: {
      size: "default",
    },
    variants: {
      size: {
        default: "px-2",
        lg: "px-2",
        sm: "px-1.5",
      },
    },
  }
);

const NumberFieldDecrement = ({
  className,
  children,
  ...props
}: NumberFieldPrimitive.Decrement.Props) => {
  const { size } = useNumberFieldContext("NumberFieldDecrement");

  return (
    <NumberFieldPrimitive.Decrement
      data-slot="number-field-decrement"
      className={cn(
        numberFieldStepperVariants({ size }),
        "rounded-s-lg",
        className
      )}
      {...props}
    >
      {children ?? <Icon name="minus" aria-hidden />}
    </NumberFieldPrimitive.Decrement>
  );
};

const NumberFieldIncrement = ({
  className,
  children,
  ...props
}: NumberFieldPrimitive.Increment.Props) => {
  const { size } = useNumberFieldContext("NumberFieldIncrement");

  return (
    <NumberFieldPrimitive.Increment
      data-slot="number-field-increment"
      className={cn(
        numberFieldStepperVariants({ size }),
        "rounded-e-lg",
        className
      )}
      {...props}
    >
      {children ?? <Icon name="plus" aria-hidden />}
    </NumberFieldPrimitive.Increment>
  );
};

const numberFieldLayerVariants = cva(
  "pointer-events-none absolute inset-0 content-center overflow-hidden whitespace-pre",
  {
    defaultVariants: {
      size: "default",
    },
    variants: {
      size: {
        default: "px-2.5",
        lg: "px-2.5",
        sm: "px-2",
      },
    },
  }
);

const numberFieldInputVariants = cva(
  "relative size-full min-w-0 bg-transparent [text-align:inherit] text-transparent caret-foreground outline-none group-data-composing/number-field-input:text-foreground selection:bg-ring/25 placeholder:text-muted-foreground",
  {
    defaultVariants: {
      size: "default",
    },
    variants: {
      size: {
        default: "px-2.5",
        lg: "px-2.5",
        sm: "px-2",
      },
    },
  }
);

type NumberFieldInputProps = Omit<
  NumberFieldPrimitive.Input.Props,
  "className" | "render"
> & {
  /** Styles the text box. Alignment and font reach both the input and its morph. */
  className?: string;
};

/**
 * An <input> places its text about a pixel off from the same text in any other
 * element, so the visible text is always drawn by these layers and the input
 * only supplies the caret, selection, and editing. Plain text shows at rest and
 * while typing; the morph layer takes over only while a value animates, where
 * its slightly different glyph spacing is lost in the motion.
 */
const NumberFieldInputLayers = ({
  inputProps,
  value,
  typing,
  composing,
  animated,
  className,
  textRef,
  morphRef,
  size,
}: {
  inputProps: React.ComponentPropsWithRef<"input">;
  value: string;
  typing: boolean;
  composing: boolean;
  animated: boolean;
  className?: string;
  textRef: React.Ref<HTMLSpanElement>;
  morphRef: React.Ref<HTMLSpanElement>;
  size: NumberFieldSize;
}) => {
  const reducedMotion = useReducedMotion();
  const [shownValue, setShownValue] = React.useState(value);
  // The value being animated, or null at rest. Each new value restarts the fallback timer.
  const [morphingValue, setMorphingValue] = React.useState<string | null>(null);
  const morphing = !reducedMotion && morphingValue !== null;

  // Decided while rendering, so the plain layer never paints a new value first.
  if (value !== shownValue) {
    setShownValue(value);
    setMorphingValue(animated && !reducedMotion && !typing ? value : null);
  }

  const fallback = useTimeout();

  React.useEffect(() => {
    // A skipped animation may never report completion.
    if (morphingValue !== null) {
      fallback.start(1000, () => {
        setMorphingValue((current) =>
          current === morphingValue ? null : current
        );
      });
    }

    return fallback.clear;
  }, [fallback, morphingValue]);

  return (
    <span
      data-slot="number-field-input-wrapper"
      data-typing={typing || undefined}
      data-morphing={morphing || undefined}
      data-composing={composing || undefined}
      className={cn(
        "group/number-field-input relative flex min-w-0 grow text-center",
        className
      )}
    >
      <span
        ref={textRef}
        aria-hidden="true"
        data-slot="number-field-text"
        className={cn(
          numberFieldLayerVariants({ size }),
          "group-data-composing/number-field-input:invisible group-data-morphing/number-field-input:invisible"
        )}
      >
        {value}
      </span>
      <span
        ref={morphRef}
        aria-hidden="true"
        data-slot="number-field-display"
        className={cn(
          numberFieldLayerVariants({ size }),
          "invisible group-data-composing/number-field-input:invisible group-data-morphing/number-field-input:visible"
        )}
      >
        <TextMorph
          disabled={!animated}
          onAnimationComplete={() => {
            setMorphingValue(null);
          }}
        >
          {value}
        </TextMorph>
      </span>
      <input
        {...inputProps}
        className={cn(
          // Composition text isn't in Base UI's value yet, so it shows natively.
          numberFieldInputVariants({ size }),
          inputProps.className
        )}
      />
    </span>
  );
};

const NumberFieldInput = ({
  className,
  onBlur,
  onChange,
  onCompositionEnd,
  onCompositionStart,
  onKeyDown,
  onPointerDown,
  onScroll,
  ...props
}: NumberFieldInputProps) => {
  const { typing, setTyping, animated, grouping, size } =
    useNumberFieldContext("NumberFieldInput");

  const [composing, setComposing] = React.useState(false);
  const textRef = React.useRef<HTMLSpanElement>(null);
  const morphRef = React.useRef<HTMLSpanElement>(null);

  return (
    <NumberFieldPrimitive.Input
      data-slot="number-field-input"
      onChange={(event) => {
        // Runs before Base UI's own handler, which then reads the regrouped text.
        const input = event.currentTarget;
        const { nativeEvent } = event;

        const isComposing =
          nativeEvent instanceof InputEvent && nativeEvent.isComposing;

        const next =
          grouping && !isComposing && input.selectionStart !== null
            ? regroup(input.value, input.selectionStart, grouping)
            : null;

        if (next) {
          input.value = next.text;
          input.setSelectionRange(next.caret, next.caret);
        }

        // Also covers partial text, like a lone "-", that Base UI can't parse yet.
        setTyping(true);
        onChange?.(event);
      }}
      onPointerDown={(event) => {
        // Placing the caret or selecting needs the real glyphs under the pointer.
        setTyping(true);
        onPointerDown?.(event);
      }}
      onKeyDown={(event) => {
        setTyping(!stepKeys.has(event.key));
        onKeyDown?.(event);
      }}
      onBlur={(event) => {
        setTyping(false);
        onBlur?.(event);
      }}
      onCompositionStart={(event) => {
        setComposing(true);
        onCompositionStart?.(event);
      }}
      onCompositionEnd={(event) => {
        setComposing(false);
        onCompositionEnd?.(event);
      }}
      onScroll={(event) => {
        // Each layer is its own clipped scroller; mirroring keeps it on the caret.
        for (const layer of [textRef.current, morphRef.current]) {
          if (layer) {
            layer.scrollLeft = event.currentTarget.scrollLeft;
          }
        }

        onScroll?.(event);
      }}
      render={(inputProps, state) => (
        <NumberFieldInputLayers
          inputProps={inputProps}
          value={state.inputValue}
          typing={typing}
          composing={composing}
          animated={animated}
          className={className}
          textRef={textRef}
          morphRef={morphRef}
          size={size}
        />
      )}
      {...props}
    />
  );
};

const NumberFieldScrubArea = ({
  className,
  label,
  ...props
}: NumberFieldPrimitive.ScrubArea.Props & { label: string }) => {
  const { fieldId } = useNumberFieldContext("NumberFieldScrubArea");

  return (
    <NumberFieldPrimitive.ScrubArea
      data-slot="number-field-scrub-area"
      className={cn("flex cursor-ew-resize", className)}
      {...props}
    >
      <FieldLabel htmlFor={fieldId} className="cursor-ew-resize">
        {label}
      </FieldLabel>
      <NumberFieldPrimitive.ScrubAreaCursor className="drop-shadow-[0_1px_1px_var(--cursor-shadow)]">
        <svg
          aria-hidden="true"
          width="26"
          height="14"
          viewBox="0 0 24 14"
          fill="var(--color-cursor-fill)"
          stroke="var(--color-cursor-stroke)"
        >
          <path d="M19.5 5.5L6.5 5.52V2L1 7L6.5 12L6.5 8.5L19.5 8.5V12L25 7L19.5 2V5.5Z" />
        </svg>
      </NumberFieldPrimitive.ScrubAreaCursor>
    </NumberFieldPrimitive.ScrubArea>
  );
};

export {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldScrubArea,
};

export type { NumberFieldInputProps, NumberFieldProps };
