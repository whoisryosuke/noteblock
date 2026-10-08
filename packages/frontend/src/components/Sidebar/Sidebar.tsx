import { useEffect, useState } from "react";
import { drawerRecipe } from "../../styles/drawer";
import { Drawer } from "@base-ui/react";
import { useRouterState } from "@tanstack/react-router";
import { BiSidebar, BiXCircle } from "react-icons/bi";
import SidebarContent from "./SidebarContent";
import { Stack } from "../../../styled-system/jsx";

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const classes = drawerRecipe({ direction: "left" });
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });

  const handleOpenChange = (open: boolean) => {
    if (isOpen !== open) setIsOpen(open);
  };

  // Overlay drawer on every breakpoint (P6.2): dismiss on navigation so
  // a tapped page link never leaves the drawer covering the new page.
  // (oxlint set-state-in-effect fires here; same-value sets are no-ops and
  // there is no navigation event to hang this on instead — see Decisions.)
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  return (
    <Drawer.Root
      swipeDirection="left"
      open={isOpen}
      onOpenChange={handleOpenChange}
    >
      <Drawer.Trigger className={classes.trigger} aria-label="Open sidebar">
        <BiSidebar aria-hidden="true" />
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className={classes.backdrop} />
        <Drawer.Viewport className={classes.viewport}>
          <Drawer.Popup
            className={classes.popup}
            // Notch/status-bar inset: Panda can't express env(), so an
            // inline style carries it (§3.7 dynamic-value exception).
            style={{ paddingLeft: "env(safe-area-inset-left)" }}
          >
            <Drawer.Content className={classes.content}>
              <SidebarContent />

              <Stack justify="end">
                <Drawer.Close className={classes.close} aria-label="Close sidebar">
                  <BiXCircle aria-hidden="true" />
                </Drawer.Close>
              </Stack>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
};

export default Sidebar;
