export const updateResizeGlow = (element: HTMLElement, event: PointerEvent) => {
  const rect = element.getBoundingClientRect();
  const horizontal = element.getAttribute("aria-orientation") === "horizontal";

  const position = horizontal
    ? event.clientX - rect.left
    : event.clientY - rect.top;

  element.style.setProperty("--resize-glow-position", `${position}px`);
};
