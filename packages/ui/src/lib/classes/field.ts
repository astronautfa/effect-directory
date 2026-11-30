/**
 * A selectable surface-frame: flat, hairline-framed and translucent, so it reads on the canvas, a
 * panel, a popover or a dialog. Hover and a checked control inside tint it; focus and validity
 * colour the rim.
 */
export const choiceCardClassName =
  "group/field-card relative rounded-lg border surface-frame p-panel-sm transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none not-data-disabled:not-has-data-checked:hover:[--surface-tint:var(--surface-tint-hover)] has-data-checked:[--surface-rim:color-mix(in_srgb,var(--selection)_30%,transparent)] has-data-checked:[--surface-tint:var(--surface-tint-selected)] has-focus-visible:[--surface-rim:var(--ring)] data-invalid:[--surface-rim:var(--error)]";
