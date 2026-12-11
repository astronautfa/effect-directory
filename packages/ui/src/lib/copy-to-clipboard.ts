interface CopyToClipboardState {
  status: "idle" | "copied" | "error";
  revision: number;
  isCopied: boolean;
  isPending: boolean;
  error: unknown;
}

interface CopyToClipboardOptions {
  timeout?: number;
  onCopy?: () => void;
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- a clipboard write or a value producer can throw anything.
  onError?: (error: unknown) => void;
}

type CopyToClipboardValue = string | (() => Promise<string>);

const idleState: CopyToClipboardState = {
  error: null,
  isCopied: false,
  isPending: false,
  revision: 0,
  status: "idle",
};

/** Framework-independent clipboard lifecycle. Dispose when the owner unmounts. */
const createCopyToClipboard = () => {
  let state = idleState;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let generation = 0;
  const listeners = new Set<() => void>();

  const update = (next: CopyToClipboardState) => {
    state = next;

    for (const listener of listeners) {
      listener();
    }
  };

  return {
    async copyToClipboard(
      value: CopyToClipboardValue,
      { timeout = 2000, onCopy, onError }: CopyToClipboardOptions = {}
    ): Promise<boolean> {
      if (state.isPending) {
        return false;
      }

      generation += 1;
      const operation = generation;
      clearTimeout(timer);
      update({ ...state, isPending: true });

      try {
        // Missing on the server and in insecure contexts, whatever the DOM types say.
        const host: { navigator?: { clipboard?: Partial<Clipboard> } } =
          globalThis;

        if (!host.navigator?.clipboard?.writeText) {
          throw new Error("Clipboard access is unavailable");
        }

        const text =
          // oxlint-disable-next-line anti-slop/no-runtime-typeof -- "a string or a function that produces one" is this value's contract.
          typeof value === "function" ? await value() : value;

        if (operation !== generation) {
          return false;
        }

        await navigator.clipboard.writeText(text);
      } catch (error) {
        if (operation === generation) {
          update({
            error,
            isCopied: false,
            isPending: false,
            revision: state.revision + 1,
            status: "error",
          });

          if (timeout !== 0) {
            timer = setTimeout(() => {
              if (generation === operation) {
                update({ ...idleState, revision: state.revision });
              }
            }, timeout);
          }

          onError?.(error);
        }

        return false;
      }

      if (operation !== generation) {
        return true;
      }

      update({
        error: null,
        isCopied: true,
        isPending: false,
        revision: state.revision + 1,
        status: "copied",
      });

      if (timeout !== 0) {
        timer = setTimeout(() => {
          if (generation === operation) {
            update({ ...idleState, revision: state.revision });
          }
        }, timeout);
      }

      onCopy?.();

      return true;
    },
    dispose() {
      generation += 1;
      clearTimeout(timer);
      state = idleState;
    },
    getServerSnapshot: () => idleState,
    getSnapshot: () => state,
    // Arrow functions, so callers can pass these on without the object.
    reset: () => {
      generation += 1;
      clearTimeout(timer);
      update({ ...idleState, revision: state.revision });
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
};

export { createCopyToClipboard };

export type {
  CopyToClipboardOptions,
  CopyToClipboardState,
  CopyToClipboardValue,
};
