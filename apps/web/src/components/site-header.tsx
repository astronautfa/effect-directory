import { Button } from "@effect-directory/ui/components/button";
import { Icon } from "@effect-directory/ui/components/icon";
import { Link } from "@effect-directory/ui/components/link";
import { SidebarTrigger } from "@effect-directory/ui/components/sidebar";

import { collectionInfo, entryCollections } from "../content/collections.ts";
import { site } from "../site.ts";
import { FrameLines, FrameRule } from "./frame.tsx";
import { Logo } from "./logo.tsx";
import { SearchButton } from "./search-palette.tsx";

/** The collections as tabs; the current one is underlined. */
const Tabs = () => (
  <nav aria-label="Collections" className="hidden md:block">
    <ul className="frame-container flex h-11 gap-7">
      {entryCollections.map((collection) => (
        <li
          className="relative flex text-caption font-medium text-muted-foreground transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 hover:text-foreground hover:after:bg-muted-foreground has-aria-[current=page]:text-foreground has-aria-[current=page]:after:bg-foreground"
          key={collection}
        >
          <Link params={{ collection }} to="/$collection">
            <span className="flex h-full items-center">
              {collectionInfo[collection].title}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);

export const SiteHeader = ({ onSearch }: { readonly onSearch: () => void }) => (
  <header className="relative z-30 shrink-0 bg-background">
    <FrameLines />
    <div className="frame-container flex h-14 items-center justify-between gap-3 md:h-16">
      <Logo />
      <div className="flex items-center gap-1">
        <SearchButton onClick={onSearch} />
        <Button
          aria-label="Source on GitHub"
          href={site.repository}
          size="icon-sm"
          variant="ghost"
        >
          <Icon name="github" />
        </Button>
        {/* Opens the navigation drawer; hidden once the tabs show. */}
        <SidebarTrigger className="md:hidden" />
      </div>
    </div>
    <FrameRule className="hidden md:block" />
    <Tabs />
    <FrameRule />
  </header>
);
