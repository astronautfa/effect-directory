import { Button } from "@effect-directory/ui/components/button";
import { Icon } from "@effect-directory/ui/components/icon";
import { Link } from "@effect-directory/ui/components/link";
import { SidebarTrigger } from "@effect-directory/ui/components/sidebar";
import { useLayoutEffect, useRef } from "react";
import { FrameLines, FrameRule } from "#components/frame";
import { Logo } from "#components/logo";
import { SearchButton } from "#components/search-palette";
import { collectionInfo, entryCollections } from "#content/collections";
import { site } from "#site";

/** The collections as tabs; a shared underline follows the current link. */
const Tabs = () => {
  const listRef = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const list = listRef.current;

    const updateIndicator = () => {
      if (!list) {
        return;
      }

      const active = list.querySelector('a[aria-current="page"]');

      if (!active || list.clientWidth === 0) {
        return;
      }

      const bounds = active.getBoundingClientRect();
      list.style.setProperty(
        "--tab-indicator-x",
        `${bounds.left - list.getBoundingClientRect().left}px`
      );
      list.style.setProperty("--tab-indicator-width", `${bounds.width}px`);
      list.dataset.indicatorReady = "";
    };

    const routeObserver = new MutationObserver(updateIndicator);
    const resizeObserver = new ResizeObserver(updateIndicator);

    if (list) {
      routeObserver.observe(list, {
        attributes: true,
        attributeFilter: ["aria-current"],
        subtree: true,
      });
      resizeObserver.observe(list);

      for (const link of list.querySelectorAll("a")) {
        resizeObserver.observe(link);
      }

      updateIndicator();
    }

    return () => {
      routeObserver.disconnect();
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <nav aria-label="Collections" className="hidden md:block">
      <ul
        className="frame-container collection-tabs motion-safe:after:transition-tab-indicator relative flex h-11 gap-7 after:pointer-events-none after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-[var(--tab-indicator-width,0px)] after:translate-x-[var(--tab-indicator-x,0px)] after:bg-foreground/70 after:opacity-0 data-[indicator-ready]:has-[a[aria-current=page]]:after:opacity-100 motion-safe:after:duration-250 motion-safe:after:ease-out"
        ref={listRef}
      >
        {entryCollections.map((collection) => (
          <li
            className="flex text-caption font-medium text-muted-foreground transition-colors hover:text-foreground has-aria-[current=page]:text-foreground"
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
};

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
