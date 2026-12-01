import { SidebarProvider } from "@effect-directory/ui/components/sidebar";
import { useHotkey } from "@tanstack/react-hotkeys";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { FrameLines } from "#components/frame";
import { MobileMenu } from "#components/mobile-menu";
import { SearchPalette } from "#components/search-palette";
import { SiteFooter } from "#components/site-footer";
import { SiteHeader } from "#components/site-header";

/*
 * The frame around every page. It fills the viewport: the header stays in place
 * and only the content area scrolls. On small screens Erbium's sidebar supplies
 * the navigation drawer.
 */
export const SiteShell = ({ children }: { readonly children: ReactNode }) => {
  const [searching, setSearching] = useState(false);
  const content = useRef<HTMLDivElement>(null);

  // Arrow, space and page keys scroll what has focus, and the document cannot.
  useEffect(() => {
    if (document.activeElement === document.body) {
      content.current?.focus({ preventScroll: true });
    }
  }, []);

  useHotkey(
    "Mod+K",
    () => {
      setSearching((open) => !open);
    },
    { requireReset: true }
  );

  const search = () => {
    setSearching(true);
  };

  return (
    <>
      <SidebarProvider className="h-svh min-h-0 flex-col overflow-hidden">
        <MobileMenu />
        <SiteHeader onSearch={search} />
        <div
          className="page-scroll relative min-h-0 flex-1 overflow-y-auto"
          data-scroll-restoration-id="page"
          ref={content}
          tabIndex={-1}
        >
          {/* At least as tall as the area, so a short page keeps its footer low. */}
          <div className="relative flex min-h-full flex-col">
            <FrameLines />
            <main className="flex-1" id="content">
              {children}
            </main>
            <SiteFooter />
          </div>
        </div>
      </SidebarProvider>
      <SearchPalette onOpenChange={setSearching} open={searching} />
    </>
  );
};
