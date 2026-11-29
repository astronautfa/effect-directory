/** Lets a keyboard reader jump past the navigation; it appears when focused. */
export const SkipLink = () => (
  // oxlint-disable-next-line github/a11y-no-visually-hidden-interactive-element -- a skip link shows itself on focus
  <a
    className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
    href="#content"
  >
    Skip to content
  </a>
);
