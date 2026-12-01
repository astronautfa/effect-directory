import { TargetLink } from "@effect-directory/ui/components/link";

/** Lets a keyboard reader jump past the navigation; it appears when focused. */
export const SkipLink = () => (
  <TargetLink
    // oxlint-disable-next-line shadcn/no-restyle -- the skip link needs custom focus styling to appear above the navigation
    className="sr-only focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
    href="#content"
    reloadDocument
  >
    Skip to content
  </TargetLink>
);
