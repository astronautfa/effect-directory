/** The ways to take a page elsewhere: as Markdown, or to edit it. */
import {
  CopyButton,
  CopyButtonIcon,
  CopyButtonLabel,
  CopyButtonLabelCopied,
  CopyButtonLabelError,
  CopyButtonLabelIdle,
} from "@effect-directory/ui/components/blocks/copy-button";
import { Icon } from "@effect-directory/ui/components/icon";
import { TargetLink } from "@effect-directory/ui/components/link";
import { buttonVariants } from "@effect-directory/ui/lib/classes/button";
import { useCallback } from "react";

export const MarkdownLink = ({ href }: { readonly href: string }) => (
  <TargetLink
    className={buttonVariants({ size: "sm", variant: "ghost" })}
    href={href}
    reloadDocument
  >
    <Icon data-icon="inline-start" name="lang-markdown" />
    Markdown
  </TargetLink>
);

export const CopyMarkdown = ({ href }: { readonly href: string }) => {
  const markdown = useCallback(async () => {
    const response = await fetch(href);

    if (!response.ok) {
      throw new Error("Markdown is unavailable");
    }

    return await response.text();
  }, [href]);

  return (
    <CopyButton size="sm" value={markdown} variant="ghost">
      <CopyButtonIcon />
      <CopyButtonLabel>
        <CopyButtonLabelIdle>Copy page</CopyButtonLabelIdle>
        <CopyButtonLabelCopied>Copied</CopyButtonLabelCopied>
        <CopyButtonLabelError>Failed</CopyButtonLabelError>
      </CopyButtonLabel>
    </CopyButton>
  );
};
