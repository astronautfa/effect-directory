import { Field as FieldPrimitive } from "@base-ui/react/field";
import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { createContext, useContext, useMemo, useState } from "react";

import {
  choiceCardClassName,
  errorRevealClassName,
  errorTextClassName,
} from "@effect-directory/ui/lib/classes/field";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Separator } from "@effect-directory/ui/components/separator";

type FieldRootProps = FieldPrimitive.Root.Props & {
  /** Marks the field label or legend as required. */
  required?: boolean;
};

/** Whether the surrounding field, fieldset or questionnaire item must be answered. */
const FieldRequiredContext = createContext(false);
const useFieldRequired = () => useContext(FieldRequiredContext);

/** The required asterisk after a label or legend; the control's `required` announces it. */
const RequiredMark = () => (
  <span aria-hidden="true" className="text-error">
    *
  </span>
);

/**
 * Base UI's grouped-field pattern: a `Field.Root` rendered as the `<fieldset>`.
 * The legend names the group, and a `FieldDescription`, `FieldError` or
 * `FieldItem` directly inside it wires to the group's control, e.g. a radio or
 * checkbox group.
 */
const FieldSet = ({
  className,
  required = false,
  ...props
}: FieldRootProps) => (
  <FieldRequiredContext.Provider value={required}>
    <FieldPrimitive.Root
      render={<FieldsetPrimitive.Root />}
      data-slot="field-set"
      className={cn(
        "flex flex-col gap-group [--field-gap:var(--space-group)] has-[>[data-slot=checkbox-group]]:gap-related has-[>[data-slot=checkbox-group]]:[--field-gap:var(--space-related)] has-[>[data-slot=radio-group]]:gap-related has-[>[data-slot=radio-group]]:[--field-gap:var(--space-related)]",
        className
      )}
      {...props}
    />
  </FieldRequiredContext.Provider>
);

const FieldLegend = ({
  children,
  className,
  variant = "legend",
  ...props
}: FieldsetPrimitive.Legend.Props & { variant?: "legend" | "label" }) => {
  const required = useFieldRequired();

  return (
    <FieldsetPrimitive.Legend
      data-slot="field-legend"
      data-variant={variant}
      className={cn(
        "mb-1.5 font-medium data-[variant=label]:text-control data-[variant=legend]:text-body",
        className
      )}
      {...props}
    >
      {children}
      {required ? (
        <>
          {" "}
          <RequiredMark />
        </>
      ) : null}
    </FieldsetPrimitive.Legend>
  );
};

const FieldGroup = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="field-group"
    className={cn(
      "group/field-group @container/field-group flex w-full flex-col gap-group data-[slot=checkbox-group]:gap-related *:data-[slot=field-group]:gap-group",
      className
    )}
    {...props}
  />
);

/*
 * A horizontal row that pairs a choice control (`[data-choice]`: checkbox,
 * radio, switch) with a direct `FieldLabel` or `FieldContent` matches the
 * `choice-row` variant (variants.css). It top-aligns and offsets the control by
 * `choice-first-line` (sizing.css), so the control is centred on the label's
 * first line however far the label or description wraps. The offset is derived
 * from tokens; never hand-tune it with `mt-*` on the control or `items-*` on
 * the row.
 *
 * The card variant is a selectable surface-frame: flat, hairline-framed and
 * translucent, so it reads on the canvas, a panel, a popover or a dialog. The
 * rim and tint come from state: hover and a checked control (switch, checkbox,
 * radio) tint it, focus and validity color the rim. The label stretches over
 * the card, so the whole card toggles its control.
 */
const fieldVariants = cva(
  "group/field flex w-full gap-related [--field-gap:var(--space-related)] data-invalid:text-error",
  {
    defaultVariants: {
      orientation: "vertical",
      variant: "default",
    },
    variants: {
      orientation: {
        horizontal:
          "flex-row items-center [--field-gap:0px] has-[>[data-slot=field-content]]:items-start *:data-[slot=field-label]:flex-auto choice-row:items-start choice-row:*:data-choice:choice-first-line",
        // Wide enough: the label in the first column, the control, description and error in the second.
        responsive:
          "flex-col *:w-full @md/field-group:grid @md/field-group:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @md/field-group:*:col-start-2 @md/field-group:*:data-[slot=field-label]:col-start-1 @md/field-group:*:data-[slot=field-label]:row-start-1 [&>.sr-only]:w-auto",
        // A one-time code sits centred, so the text around it centres with it.
        vertical:
          "flex-col *:w-full has-[>[data-slot=otp-field]]:items-center has-[>[data-slot=otp-field]]:text-center has-[>[data-slot=otp-field]]:*:data-[slot=field-description]:text-center has-[>[data-slot=otp-field]]:*:data-[slot=field-label]:w-fit [&>.sr-only]:w-auto",
      },
      variant: {
        card: choiceCardClassName,
        default: "",
      },
    },
  }
);

/**
 * Base UI `Field.Root`: wires the label, description, error and control, and
 * exposes `name`, `invalid`, `dirty`, `touched` and `disabled`. Set `required`
 * to mark the field label. Inside TanStack Form, `field.Field` binds the
 * name and validation state to the surrounding `form.AppField`. `FieldError`
 * opens its own room, and any other content that comes or goes lands at once.
 */
const Field = ({
  className,
  orientation = "vertical",
  required = false,
  variant = "default",
  ...props
}: FieldRootProps & VariantProps<typeof fieldVariants>) => (
  <FieldRequiredContext.Provider value={required}>
    <FieldPrimitive.Root
      data-slot="field"
      data-orientation={orientation}
      data-variant={variant}
      className={cn(fieldVariants({ orientation, variant }), className)}
      {...props}
    />
  </FieldRequiredContext.Provider>
);

const FieldContent = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="field-content"
    className={cn(
      "group/field-content flex flex-1 flex-col gap-joined [--field-gap:var(--space-joined)]",
      className
    )}
    {...props}
  />
);

const FieldLabel = ({
  children,
  className,
  ...props
}: FieldPrimitive.Label.Props) => {
  const required = useFieldRequired();

  return (
    <FieldPrimitive.Label
      data-slot="field-label"
      className={cn(
        "group/field-label peer/field-label flex w-fit gap-related text-control select-none group-data-[variant=card]/field:w-full group-data-[variant=card]/field:after:absolute group-data-[variant=card]/field:after:inset-0 data-disabled:pointer-events-none data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      {required ? <RequiredMark /> : null}
    </FieldPrimitive.Label>
  );
};

/**
 * Helper information is replaced by the error while the field is invalid. A
 * hidden marker keeps its place, so the error takes it over at once instead of
 * opening below it.
 */
const FieldDescription = ({
  className,
  ...props
}: FieldPrimitive.Description.Props) => (
  <FieldPrimitive.Validity>
    {({ validity }) =>
      validity.valid === false ? (
        <span hidden data-slot="field-description" data-replaced="" />
      ) : (
        <FieldPrimitive.Description
          data-slot="field-description"
          className={cn(
            "text-start text-caption font-normal text-muted-foreground group-has-data-horizontal/field:text-balance [[data-variant=legend]+&]:-mt-1.5",
            "last:mt-0 nth-last-2:-mt-1",
            "inline-links",
            className
          )}
          {...props}
        />
      )
    }
  </FieldPrimitive.Validity>
);

const FieldSeparator = ({
  children,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  children?: React.ReactNode;
}) => {
  const hasContent =
    children !== undefined && children !== null && children !== false;

  return (
    <div
      data-slot="field-separator"
      data-content={hasContent}
      className={cn(
        "relative -my-2 flex h-5 items-center text-caption group-data-[variant=outline]/field-group:-mb-2",
        className
      )}
      {...props}
    >
      <Separator className="text-muted-foreground">
        {hasContent ? (
          <span data-slot="field-separator-content">{children}</span>
        ) : null}
      </Separator>
    </div>
  );
};

type FieldErrorProps = FieldPrimitive.Error.Props & {
  /**
   * Messages from a form library. `FormFieldError` from `./form` passes the
   * TanStack Form field's errors, decoded from strings or Standard Schema
   * issues such as Effect Schema's. Duplicate messages collapse. When set, the
   * error shows exactly while there is at least one message; otherwise Base
   * UI's `match` rules apply.
   */
  errors?: readonly string[];
};

/** The field's error. It opens its own room and closes it again, moving only what comes after it. */
const FieldError = ({
  className,
  children,
  errors,
  match,
  ...props
}: FieldErrorProps) => {
  const messages = useMemo(
    () => [...new Set((errors ?? []).filter((message) => message.length > 0))],
    [errors]
  );

  const key = messages.join("\n");
  // Keep the last message mounted while Base UI plays the exit transition.
  const [shownKey, setShownKey] = useState(key);

  if (key && key !== shownKey) {
    setShownKey(key);
  }

  const shown = key || shownKey ? (key || shownKey).split("\n") : [];

  let content = children;

  if (errors) {
    content =
      shown.length > 1 ? (
        <ul className="ms-4 flex list-disc flex-col gap-tight">
          {shown.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      ) : (
        shown[0]
      );
  }

  return (
    <FieldPrimitive.Error
      data-slot="field-error"
      role="alert"
      match={errors ? messages.length > 0 : match}
      render={({ children: message, ...error }) => (
        <div {...error}>
          <div className={errorTextClassName}>{message}</div>
        </div>
      )}
      className={cn(
        errorRevealClassName,
        "data-ending-style:-mt-(--field-gap) data-ending-style:grid-rows-[0fr] data-ending-style:opacity-0 data-starting-style:-mt-(--field-gap) data-starting-style:grid-rows-[0fr] data-starting-style:opacity-0",
        // It takes a description's place at once, and gives it back at once.
        "[[data-replaced]~&]:transition-none [[data-slot=field-description]:not([data-replaced])~&]:data-ending-style:hidden [[data-slot=field-description]:not([data-replaced])~&]:data-ending-style:transition-none",
        className
      )}
      {...props}
    >
      {content}
    </FieldPrimitive.Error>
  );
};

/**
 * Base UI `Field.Item`: one checkbox or radio inside a group, with its own
 * label, description and disabled scope. Takes the same layout props as `Field`,
 * so `variant="card"` turns each item into a choice card.
 */
const FieldItem = ({
  className,
  orientation = "vertical",
  variant = "default",
  ...props
}: FieldPrimitive.Item.Props & VariantProps<typeof fieldVariants>) => (
  <FieldRequiredContext.Provider value={false}>
    <FieldPrimitive.Item
      data-slot="field-item"
      data-orientation={orientation}
      data-variant={variant}
      className={cn(fieldVariants({ orientation, variant }), className)}
      {...props}
    />
  </FieldRequiredContext.Provider>
);

const FieldControl = ({ required, ...props }: FieldPrimitive.Control.Props) => {
  const fieldRequired = useFieldRequired();

  return (
    <FieldPrimitive.Control required={required ?? fieldRequired} {...props} />
  );
};

const FieldValidity = FieldPrimitive.Validity;

export {
  Field,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldContent,
  FieldItem,
  FieldControl,
  FieldValidity,
  FieldRequiredContext,
  RequiredMark,
  useFieldRequired,
};
