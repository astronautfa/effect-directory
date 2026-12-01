/** A parsed Markdown tree drawn with Erbium components. */
import { CopyButton } from "@effect-directory/ui/components/blocks/copy-button";
import { Link, TargetLink } from "@effect-directory/ui/components/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@effect-directory/ui/components/table";
import type { MarkdownDocument } from "@tanstack/markdown";
import { renderMarkdownReact } from "@tanstack/markdown/react";
import type { MarkdownComponents } from "@tanstack/markdown/react";
import { useCallback, useRef } from "react";
import type { ComponentProps } from "react";
import { highlight } from "#components/highlighter";
import { fileContentType } from "#server/negotiation";

const ProseLink = ({ href = "", children, ...props }: ComponentProps<"a">) => {
  if (
    href.startsWith("/") &&
    !href.startsWith("//") &&
    fileContentType(href) === undefined
  ) {
    return (
      <Link {...props} to={href}>
        {children}
      </Link>
    );
  }

  const external = href.startsWith("https:");

  return (
    <TargetLink
      {...props}
      href={href}
      rel={external ? "noopener noreferrer" : undefined}
      reloadDocument
      target={external ? "_blank" : undefined}
    >
      {children}
    </TargetLink>
  );
};

const CodeBlock = (props: ComponentProps<"pre">) => {
  const block = useRef<HTMLPreElement>(null);

  // oxlint-disable-next-line eslint/require-await -- CopyButton takes an async function, and there is nothing to await
  const code = useCallback(async () => block.current?.textContent ?? "", []);

  return (
    <div className="not-typeset code-block">
      {/* Focusable, so a keyboard can scroll long lines. */}
      <pre
        {...props}
        className="text-code-block"
        ref={block}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region has to be focusable
        tabIndex={0}
      />
      <div className="code-block-copy">
        <CopyButton aria-label="Copy code" size="icon-xs" value={code} />
      </div>
    </div>
  );
};

const CodeFrame = ({ children }: ComponentProps<"figure">) => (
  <figure className="not-typeset code-frame">{children}</figure>
);

const ProseTable = (props: ComponentProps<"table">) => (
  <Table
    {...props}
    className="[&_td]:whitespace-normal [&_th]:whitespace-normal"
    containerProps={{
      "aria-label": "Table",
      className: "not-typeset mt-6",
      role: "region",
      tabIndex: 0,
    }}
  />
);

const components = {
  a: ProseLink,
  figure: CodeFrame,
  pre: CodeBlock,
  table: ProseTable,
  tbody: TableBody,
  td: TableCell,
  th: TableHead,
  thead: TableHeader,
  tr: TableRow,
} satisfies MarkdownComponents;

export const Prose = ({ tree }: { readonly tree: MarkdownDocument }) => (
  <div className="typeset">
    {renderMarkdownReact(tree, {
      components,
      headingAnchors: { className: "heading-anchor" },
      highlighter: highlight,
    })}
  </div>
);
