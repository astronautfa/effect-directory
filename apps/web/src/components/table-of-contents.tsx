import {
  TableOfContents as Outline,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsRoot,
  TableOfContentsTitle,
} from "@effect-directory/ui/components/table-of-contents";
import type { MarkdownHeading } from "@tanstack/markdown";
import { useCallback, useState } from "react";

// Entry headings start at level two; the page title is the only level one.
const shallowest = 2;
const deepest = 3;

export const TableOfContents = ({
  headings,
  minimumItems = 2,
}: {
  readonly headings: readonly MarkdownHeading[];
  readonly minimumItems?: number;
}) => {
  // The shell's content area scrolls, not the document, so the outline follows
  // whichever one it sits in.
  const [scrollRoot, setScrollRoot] = useState<HTMLElement | null>(null);

  const findScrollRoot = useCallback((outline: HTMLElement | null) => {
    setScrollRoot(
      outline?.closest<HTMLElement>("[data-scroll-restoration-id]") ?? null
    );
  }, []);

  const items = headings.flatMap(({ id, level, text }) =>
    level <= deepest ? [{ depth: level, title: text, id }] : []
  );

  if (items.length < minimumItems) {
    return null;
  }

  return (
    <TableOfContentsRoot items={items} scrollRoot={scrollRoot}>
      {/* Pulled out by the rows' padding, so the text lines up with its neighbours. */}
      <Outline className="-mx-2" ref={findScrollRoot}>
        <TableOfContentsTitle>On this page</TableOfContentsTitle>
        <TableOfContentsList>
          {items.map(({ depth, id, title }) => (
            <TableOfContentsItem
              depth={depth}
              indent={depth - shallowest}
              key={id}
            >
              <TableOfContentsLink targetId={id}>{title}</TableOfContentsLink>
            </TableOfContentsItem>
          ))}
        </TableOfContentsList>
      </Outline>
    </TableOfContentsRoot>
  );
};
