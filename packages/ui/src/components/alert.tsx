import * as React from "react";

import {
  alertClassName,
  alertDescriptionClassName,
  alertTitleClassName,
  alertVariants,
} from "@effect-directory/ui/lib/classes/alert";
import type { AlertVariant } from "@effect-directory/ui/lib/classes/alert";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Icon } from "@effect-directory/ui/components/icon";

const Alert = ({
  className,
  variant = "default",
  children,
  ...props
}: React.ComponentProps<"div"> & { variant?: AlertVariant }) => {
  const {
    className: variantClassName,
    icon,
    iconClassName,
  } = alertVariants[variant];

  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertClassName, variantClassName, className)}
      {...props}
    >
      <Icon name={icon} className={iconClassName} aria-hidden="true" />
      {children}
    </div>
  );
};

const AlertTitle = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="alert-title"
    className={cn(alertTitleClassName, className)}
    {...props}
  />
);

const AlertDescription = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="alert-description"
    className={cn(alertDescriptionClassName, className)}
    {...props}
  />
);

const AlertAction = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="alert-action"
    className={cn("absolute inset-e-2 top-2", className)}
    {...props}
  />
);

export { Alert, AlertTitle, AlertDescription, AlertAction };
