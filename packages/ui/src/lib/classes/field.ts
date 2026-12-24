export const choiceCardClassName =
  "group/field-card relative rounded-lg border surface-frame p-panel-sm transition-[background-color,box-shadow] duration-150 motion-reduce:transition-none not-data-disabled:not-has-data-checked:hover:[--surface-tint:var(--accent)] has-data-checked:[--surface-rim:color-mix(in_srgb,var(--selection)_30%,transparent)] has-data-checked:[--surface-tint:var(--accent-selected)] has-focus-visible:[--surface-rim:var(--ring)] data-invalid:surface-invalid";

/**
 * An error that opens its own room below a control, and closes it again. Its one row grows from
 * nothing, and its margin gives back the gap before it, `--field-gap`, which the layout around it
 * sets to its own. CSS does it all, so nothing is measured and nothing else in the field moves
 * except to make way. Each component adds when it is closed, from the state its primitive reports.
 */
export const errorRevealClassName =
  "grid grid-cols-[minmax(0,1fr)] grid-rows-[1fr] text-caption font-normal text-error transition-[grid-template-rows,margin,opacity,display] duration-ui-slow ease-ui-out transition-discrete motion-reduce:transition-none";

/** What an error says, clipped to the room it has. The error's only child. */
export const errorTextClassName = "block min-h-0 overflow-hidden";
