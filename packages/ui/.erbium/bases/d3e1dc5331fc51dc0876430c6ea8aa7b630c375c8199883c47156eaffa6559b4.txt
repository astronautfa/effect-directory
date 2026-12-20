import { useCallback, useState } from "react";

/** Report every request, but only keep changes made while the caller isn't supplying a value. */
export const useControllableState = <Value, Next extends Value = Value>(
  value: Value | undefined,
  defaultValue: Value,
  onChange?: (next: Next) => void
) => {
  const [local, setLocal] = useState(() => defaultValue);
  const controlled = value !== undefined;

  const change = useCallback(
    (next: Next) => {
      if (!controlled) {
        setLocal(() => next);
      }

      onChange?.(next);
    },
    [controlled, onChange]
  );

  return [controlled ? value : local, change] as const;
};
