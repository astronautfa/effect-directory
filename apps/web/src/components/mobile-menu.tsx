/**
 * The navigation drawer for small screens, composed from Erbium's sidebar as its
 * app shell is.
 */
import { Icon } from "@effect-directory/ui/components/icon";
import {
  SidebarFooter,
  SidebarHeader,
  SidebarItem,
  SidebarItemBadge,
  SidebarItemLabel,
  SidebarItemLink,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarSection,
  useSidebar,
} from "@effect-directory/ui/components/sidebar";
import { collectionIcons } from "#components/collection-icons";
import { Logo } from "#components/logo";
import { entriesIn } from "#content/catalog";
import { collectionInfo, entryCollections } from "#content/collections";

export const MobileMenu = () => {
  const { isMobile } = useSidebar();

  // Wider screens navigate from the header, so there is no sidebar at all.
  if (!isMobile) {
    return null;
  }

  return (
    <SidebarPanel>
      <SidebarHeader>
        <div className="px-2">
          <Logo />
        </div>
      </SidebarHeader>
      <SidebarNav label="Collections">
        <SidebarSection>
          <SidebarList>
            {entryCollections.map((collection) => (
              <SidebarItem key={collection}>
                <SidebarItemLink params={{ collection }} to="/$collection">
                  <Icon name={collectionIcons[collection]} />
                  <SidebarItemLabel>
                    {collectionInfo[collection].title}
                  </SidebarItemLabel>
                </SidebarItemLink>
                <SidebarItemBadge>
                  {entriesIn(collection).length}
                </SidebarItemBadge>
              </SidebarItem>
            ))}
          </SidebarList>
        </SidebarSection>
      </SidebarNav>
      <SidebarFooter>
        <SidebarList>
          <SidebarItem>
            <SidebarItemLink to="/contribute">
              <Icon name="pencil" />
              <SidebarItemLabel>Contribute</SidebarItemLabel>
            </SidebarItemLink>
          </SidebarItem>
        </SidebarList>
      </SidebarFooter>
    </SidebarPanel>
  );
};
