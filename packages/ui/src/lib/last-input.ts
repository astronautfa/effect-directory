type InputKind = "pointer" | "press" | "typing";

/** How long after an input a change still counts as its answer. */
const answerTime = 150;

let last: { at: number; kind: InputKind } | undefined;
let listening = false;

// A space typed in a field is text; elsewhere it presses what has focus.
const isPress = ({ key, repeat, target }: KeyboardEvent) => {
  if (repeat || key !== " ") {
    return !repeat && key === "Enter";
  }

  return (
    target instanceof Element &&
    target.closest("input, textarea, [contenteditable]") === null
  );
};

/** Starts noting input. Safe to call again. */
const listenForInput = () => {
  if (listening) {
    return;
  }

  listening = true;
  document.addEventListener(
    "keydown",
    (event) => {
      last = {
        at: performance.now(),
        kind: isPress(event) ? "press" : "typing",
      };
    },
    { capture: true }
  );
  document.addEventListener(
    "pointerdown",
    () => {
      last = { at: performance.now(), kind: "pointer" };
    },
    { capture: true }
  );
};

/** What a change happening now answers, if anything. */
const lastInput = (): InputKind | undefined =>
  last && performance.now() - last.at < answerTime ? last.kind : undefined;

export { lastInput, listenForInput };

export type { InputKind };
