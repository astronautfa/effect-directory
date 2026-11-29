/**
 * The site's frame: two vertical lines beside the content and horizontal rules
 * with a dot where they cross. Decoration only, shown on wide screens. The
 * geometry lives in `styles.css`.
 */
import type { ReactNode } from "react";

/** The vertical lines. They fill the nearest positioned ancestor. */
export const FrameLines = () => (
  <div aria-hidden="true" className="frame-lines" />
);

/** A horizontal rule that marks where it crosses the vertical lines. */
export const FrameRule = ({
  className = "",
}: {
  readonly className?: string;
}) => <div aria-hidden="true" className={`frame-rule ${className}`} />;

/** The content column of an ordinary page. */
export const Page = ({ children }: { readonly children: ReactNode }) => (
  <div className="frame-container py-10">{children}</div>
);
