export const inputControlClassName =
  "control-size w-full min-w-0 text-field outline-none file:inline-flex file:min-h-control-sm file:border-0 file:bg-transparent file:text-control file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed";

/** A standalone input: the control on its own field surface. */
export const inputClassName = `${inputControlClassName} rounded-lg border surface-field transition-button duration-150 motion-reduce:transition-none disabled:opacity-50`;
