import {
  TableOfContents as Outline,
  TableOfContentsItem,
  TableOfContentsLink,
  TableOfContentsList,
  TableOfContentsRoot,
  TableOfContentsTitle,
  useEntriesSource,
} from "@effect-directory/ui/components/table-of-contents";
import type { MarkdownHeading } from "@tanstack/markdown";

const deepest = 3;

export const TableOfContents = ({
  headings,
}: {
  readonly headings: readonly MarkdownHeading[];
}) => {
  const entries = headings.flatMap(({ id, level, text }) =>
    level <= deepest ? [{ depth: level, title: text, id }] : []
  );

  const source = useEntriesSource(entries);

  if (entries.length < 3) {
    return null;
  }

  return (
    <TableOfContentsRoot source={source}>
      {/* Pulled out by the rows' padding, so the text lines up with its neighbours. */}
      <Outline className="-mx-2">
        <TableOfContentsTitle>On this page</TableOfContentsTitle>
        <TableOfContentsList>
          {(entry) => (
            <TableOfContentsItem entry={entry} key={entry.id}>
              <TableOfContentsLink />
            </TableOfContentsItem>
          )}
        </TableOfContentsList>
      </Outline>
    </TableOfContentsRoot>
  );
};
