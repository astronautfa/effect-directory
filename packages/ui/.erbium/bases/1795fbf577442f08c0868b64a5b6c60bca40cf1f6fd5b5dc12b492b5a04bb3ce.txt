import { Input as InputPrimitive } from "@base-ui/react/input";
import type * as React from "react";

import { inputClassName } from "@effect-directory/ui/lib/classes/input";
import { cn } from "@effect-directory/ui/lib/erbium-utils";

const Input = ({ className, ...props }: React.ComponentProps<"input">) => (
  <InputPrimitive
    data-slot="input"
    className={cn(inputClassName, className)}
    {...props}
  />
);

export { Input };
