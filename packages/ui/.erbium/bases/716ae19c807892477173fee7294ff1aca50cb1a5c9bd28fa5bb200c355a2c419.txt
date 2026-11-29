import * as React from "react";
import { createCopyToClipboard } from "@effect-directory/ui/lib/copy-to-clipboard";
import type { CopyToClipboardOptions, CopyToClipboardValue } from "@effect-directory/ui/lib/copy-to-clipboard";

/** React adapter for the shared clipboard lifecycle. */
export const useCopyToClipboard = (options: CopyToClipboardOptions = {}) => {
  const [clipboard] = React.useState(createCopyToClipboard);

  const state = React.useSyncExternalStore(
    clipboard.subscribe,
    clipboard.getSnapshot,
    clipboard.getServerSnapshot,
  );

  React.useEffect(
    () => () => {
      clipboard.dispose();
    },
    [clipboard],
  );

  const copyToClipboard = async (value: CopyToClipboardValue): Promise<boolean> =>
    await clipboard.copyToClipboard(value, options);

  return { ...state, copyToClipboard, reset: clipboard.reset };
};

export type { CopyToClipboardOptions, CopyToClipboardValue };
