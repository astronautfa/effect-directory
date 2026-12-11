import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import * as React from "react";

import { dialogBackdropClassName } from "@effect-directory/ui/lib/classes/dialog";
import { ModalHotkeysScope } from "@effect-directory/ui/lib/modal-hotkeys-scope";
import { cn } from "@effect-directory/ui/lib/erbium-utils";
import { Button } from "@effect-directory/ui/components/button";
import { Icon } from "@effect-directory/ui/components/icon";
import { ScrollArea } from "@effect-directory/ui/components/scroll-area";
import { Separator } from "@effect-directory/ui/components/separator";

const DialogPanelContext = React.createContext(false);

const DialogModalContext =
  React.createContext<DialogPrimitive.Root.Props["modal"]>(true);

const Dialog = ({ modal = true, ...props }: DialogPrimitive.Root.Props) => (
  <DialogModalContext.Provider value={modal}>
    <DialogPrimitive.Root data-slot="dialog" modal={modal} {...props} />
  </DialogModalContext.Provider>
);

/** Suspends the page's hotkeys while a modal dialog's popup is open. */
const DialogHotkeysScope = ({ children }: { children: React.ReactNode }) => (
  <ModalHotkeysScope modal={React.useContext(DialogModalContext)}>
    {children}
  </ModalHotkeysScope>
);

const DialogTrigger = ({ ...props }: DialogPrimitive.Trigger.Props) => (
  <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
);

const DialogPortal = ({ ...props }: DialogPrimitive.Portal.Props) => (
  <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
);

const DialogClose = ({ ...props }: DialogPrimitive.Close.Props) => (
  <DialogPrimitive.Close data-slot="dialog-close" {...props} />
);

const DialogOverlay = ({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) => (
  <DialogPrimitive.Backdrop
    data-slot="dialog-overlay"
    className={cn(dialogBackdropClassName, className)}
    {...props}
  />
);

const DialogViewport = ({
  className,
  ...props
}: DialogPrimitive.Viewport.Props) => (
  <DialogPrimitive.Viewport
    data-slot="dialog-viewport"
    className={cn(
      "fixed inset-0 z-50 grid grid-rows-[1fr_auto_3fr] justify-items-center p-4",
      className
    )}
    {...props}
  />
);

const DialogPanel = ({
  className,
  children,
  showCloseButton = true,
  container,
  ...props
}: DialogPrimitive.Popup.Props &
  Pick<DialogPrimitive.Portal.Props, "container"> & {
    showCloseButton?: boolean;
  }) => (
  <DialogPanelContext.Provider value={true}>
    <DialogPortal container={container}>
      <DialogOverlay />
      <DialogViewport>
        <DialogPrimitive.Popup
          data-slot="dialog-panel"
          className={cn(
            "group/dialog-panel relative row-start-2 flex max-h-[calc(100dvh-2rem)] min-h-0 w-full max-w-full flex-col overflow-hidden rounded-xl surface-modal text-caption text-popover-foreground duration-100 outline-none sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          <DialogHotkeysScope>
            {children}
            {showCloseButton && (
              <DialogPrimitive.Close
                data-slot="dialog-close"
                render={
                  <Button
                    variant="ghost"
                    className="absolute inset-e-2 top-2"
                    size="icon-sm"
                  />
                }
              >
                <Icon name="x" />
                <span className="sr-only">Close</span>
              </DialogPrimitive.Close>
            )}
          </DialogHotkeysScope>
        </DialogPrimitive.Popup>
      </DialogViewport>
    </DialogPortal>
  </DialogPanelContext.Provider>
);

const DialogHeader = ({ className, ...props }: React.ComponentProps<"div">) => {
  if (!React.useContext(DialogPanelContext)) {
    throw new Error("DialogHeader must be used inside DialogPanel.");
  }

  return (
    <>
      <div
        data-slot="dialog-header"
        className={cn(
          "flex shrink-0 flex-col gap-tight px-panel pt-4 pb-2",
          className
        )}
        {...props}
      />
      <Separator variant="full" />
    </>
  );
};

const DialogContent = ({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) => {
  if (!React.useContext(DialogPanelContext)) {
    throw new Error("DialogContent must be used inside DialogPanel.");
  }

  return (
    <ScrollArea
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
      fade="vertical"
      scrollbar="thin"
      viewportClassName="min-h-0 flex-1 overscroll-contain"
      viewportRender={<div data-slot="dialog-content" {...props} />}
      contentClassName={cn(
        "p-panel separator-inset group-has-data-[slot=dialog-header]/dialog-panel:pt-2",
        className
      )}
    >
      {children}
    </ScrollArea>
  );
};

const DialogFooter = ({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) => {
  if (!React.useContext(DialogPanelContext)) {
    throw new Error("DialogFooter must be used inside DialogPanel.");
  }

  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex shrink-0 flex-col-reverse gap-related surface-footer px-panel py-3 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  );
};

const DialogTitle = ({ className, ...props }: DialogPrimitive.Title.Props) => (
  <DialogPrimitive.Title
    data-slot="dialog-title"
    className={cn("text-subtitle", className)}
    {...props}
  />
);

const DialogDescription = ({
  className,
  ...props
}: DialogPrimitive.Description.Props) => (
  <DialogPrimitive.Description
    data-slot="dialog-description"
    className={cn("inline-links text-caption text-muted-foreground", className)}
    {...props}
  />
);

export {
  Dialog,
  DialogClose,
  DialogPanel,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
