import { addEventListener } from "@base-ui/utils/addEventListener";
import { useEffect, useEffectEvent } from "react";

type EventMapOf<Target> = Target extends Window
  ? WindowEventMap
  : Target extends Document
    ? DocumentEventMap
    : HTMLElementEventMap;

/**
 * Listens for an event on an element, the document, or the window while the component is mounted.
 *
 * `getTarget` runs once mounted, so it can read refs and browser globals; returning `null` or
 * `undefined` listens to nothing. The latest `listener` always runs, so neither function needs to
 * be memoized.
 */
export const useEventListener = <
  Target extends Window | Document | HTMLElement,
  Type extends keyof EventMapOf<Target> & string,
>(
  getTarget: () => Target | null | undefined,
  type: Type,
  listener: (event: EventMapOf<Target>[Type]) => void
) => {
  const resolveTarget = useEffectEvent(getTarget);

  const onEvent = useEffectEvent((event: Event) => {
    // SAFETY: the listener is only registered for `type`, whose event the target's map names.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    listener(event as EventMapOf<Target>[Type]);
  });

  useEffect(() => {
    const target: EventTarget | null | undefined = resolveTarget();

    return target
      ? addEventListener(target, type, (event: Event) => {
          onEvent(event);
        })
      : undefined;
  }, [type]);
};
