import { CommandDialog } from "@effect-directory/ui/components/command";
import { SidebarRoot } from "@effect-directory/ui/components/sidebar";
import { useEffect, useRef } from "react";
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
  const content = useRef<HTMLDivElement>(null);

  // Arrow, space and page keys scroll what has focus, and the document cannot.
  useEffect(() => {
    if (document.activeElement === document.body) {
      content.current?.focus({ preventScroll: true });
    }
  }, []);

  return (
    // Around the whole frame, so the header's button and Mod+K open one palette.
    <CommandDialog>
      <SidebarRoot className="h-dvh min-h-0 flex-col overflow-hidden">
        <MobileMenu />
        <SiteHeader />
        <div
          className="page-scroll relative min-h-0 flex-1 overflow-y-auto"
          data-scroll-restoration-id="page"
          ref={content}
          tabIndex={-1}
        >
          {/* At least as tall as the area, so a short page keeps its footer low. */}
          <div className="page-frame relative flex min-h-full flex-col">
            <FrameLines />
            <main className="flex-1" id="content">
              {children}
            </main>
            <SiteFooter />
          </div>
        </div>
      </SidebarRoot>
      <SearchPalette />
    </CommandDialog>
  );
};
