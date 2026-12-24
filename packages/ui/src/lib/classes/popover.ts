const popoverPositionerClassName =
  "isolate z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) transition-[top,left,right,bottom,transform] data-instant:transition-none motion-reduce:transition-none";

/** How a popup enters and leaves: it grows from its anchor and slides in from the side it opens on. */
const popoverMotionClassName =
  "origin-(--transform-origin) outline-hidden duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-start-2 data-[side=inline-start]:slide-in-from-end-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95";

const popoverPopupClassName = `z-50 flex max-h-(--available-height) w-72 flex-col gap-related overflow-y-auto rounded-lg surface-overlay p-panel-sm text-caption text-popover-foreground separator-inset has-data-[slot=calendar]:rounded-xl has-data-[slot=calendar]:p-2 ${popoverMotionClassName}`;

export {
  popoverMotionClassName,
  popoverPopupClassName,
  popoverPositionerClassName,
};
