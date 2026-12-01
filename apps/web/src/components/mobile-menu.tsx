/**
 * The navigation drawer for small screens, composed from Erbium's sidebar as its
 * app shell is.
 */
import { Icon } from "@effect-directory/ui/components/icon";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@effect-directory/ui/components/sidebar";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { collectionIcons } from "#components/collection-icons";
import { Logo } from "#components/logo";
import { entriesIn } from "#content/catalog";
import { collectionInfo, entryCollections } from "#content/collections";

export const MobileMenu = () => {
  const { isMobile, setOpenMobile } = useSidebar();
  const router = useRouter();

  // The drawer closes once a navigation lands on another page.
  useEffect(
    () =>
      router.subscribe("onResolved", ({ pathChanged }) => {
        if (pathChanged) {
          setOpenMobile(false);
        }
      }),
    [router, setOpenMobile]
  );

  // Wider screens navigate from the header, so there is no sidebar at all.
  if (!isMobile) {
    return null;
  }

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="px-2 py-1">
          <Logo />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Collections">
          <SidebarGroup>
            <SidebarMenu>
              {entryCollections.map((collection) => (
                <SidebarMenuItem key={collection}>
                  <SidebarMenuButton params={{ collection }} to="/$collection">
                    <Icon name={collectionIcons[collection]} />
                    <span>{collectionInfo[collection].title}</span>
                  </SidebarMenuButton>
                  <SidebarMenuBadge>
                    {entriesIn(collection).length}
                  </SidebarMenuBadge>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton to="/contribute">
              <Icon name="pencil" />
              <span>Contribute</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};
