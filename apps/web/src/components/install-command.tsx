import { CopyButton } from "@effect-directory/ui/components/blocks/copy-button";

/** The command that installs or runs a tool, ready to copy. */
export const InstallCommand = ({ command }: { readonly command: string }) => (
  <div className="flex items-center gap-2 rounded-lg surface-frame py-1.5 ps-4 pe-1.5">
    {/* Long commands wrap, so the whole of one is visible before copying. */}
    <code className="min-w-0 flex-1 text-code-block wrap-break-word text-code-foreground">
      {command}
    </code>
    <CopyButton
      aria-label="Copy command"
      size="icon-sm"
      value={command}
      variant="ghost"
    />
  </div>
);
