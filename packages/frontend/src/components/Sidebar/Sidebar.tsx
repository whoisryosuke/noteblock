import React, { useState } from "react";
import { drawerRecipe } from "../../styles/drawer";
import { Drawer } from "@base-ui/react";
import { BiSidebar, BiXCircle } from "react-icons/bi";
import SidebarContent from "./SidebarContent";
import { Stack } from "../../../styled-system/jsx";

type Props = {};

const Sidebar = (props: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const classes = drawerRecipe({ direction: "left" });

  const handleOpenChange = (open: boolean) => {
    if (isOpen !== open) setIsOpen(open);
  };

  return (
    <Drawer.Root
      swipeDirection="left"
      open={isOpen}
      onOpenChange={handleOpenChange}
    >
      <Drawer.Trigger className={classes.trigger}>
        <BiSidebar />
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className={classes.backdrop} />
        <Drawer.Viewport className={classes.viewport}>
          <Drawer.Popup className={classes.popup}>
            <Drawer.Content className={classes.content}>
              <SidebarContent />

              <Stack justify="end">
                <Drawer.Close className={classes.close}>
                  <BiXCircle />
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
