import { Link } from "@effect-directory/ui/components/link";

import { FrameRule } from "./frame.tsx";

export const SiteFooter = () => (
  <footer>
    <FrameRule />
    <div className="frame-container flex flex-col gap-3 py-6 text-caption text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <p>A community project, not affiliated with Effectful Technologies.</p>
      <nav aria-label="Footer">
        <ul className="flex gap-5">
          <li className="hover:text-foreground">
            <Link to="/contribute">Contribute</Link>
          </li>
          <li className="hover:text-foreground">
            {/* A file, not a route: the browser loads it itself. */}
            <a href="/llms.txt">llms.txt</a>
          </li>
        </ul>
      </nav>
    </div>
  </footer>
);
