const selectedItemClassName =
  "data-selected:bg-accent-pressed data-selected:text-accent-foreground data-highlighted:data-selected:bg-accent-pressed data-highlighted:data-selected:text-accent-foreground";

/** Checked menu rows use Base UI's checked state instead of the selected state. */
const checkedItemClassName =
  "data-checked:bg-accent-pressed data-checked:text-accent-foreground data-checked:hover:bg-accent-pressed data-checked:focus:bg-accent-pressed data-checked:data-highlighted:bg-accent-pressed data-checked:data-highlighted:text-accent-foreground";

export { checkedItemClassName, selectedItemClassName };
