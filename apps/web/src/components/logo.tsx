import { Link } from "@effect-directory/ui/components/link";

import { site } from "../site.ts";

/** The site's name, linking home. */
export const Logo = () => (
  <Link to="/">
    <span className="text-subtitle">{site.name}</span>
  </Link>
);
