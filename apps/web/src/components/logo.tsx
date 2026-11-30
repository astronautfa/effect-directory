import { Link } from "@effect-directory/ui/components/link";

import { site } from "../site.ts";

/** The site's name, linking home. */
export const Logo = () => (
  <Link aria-label={site.name} to="/">
    <span className="text-base leading-none font-bold tracking-tight whitespace-nowrap">
      <span aria-hidden="true" className="effect-logo site-wordmark-symbol" />
      .directory
    </span>
  </Link>
);
