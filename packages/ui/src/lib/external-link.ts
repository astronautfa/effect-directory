const externalLinkAttributes = {
  // A description rather than hidden text, so it also reaches links named by `aria-label`.
  "aria-description": "Opens in a new tab",
  rel: "noopener noreferrer",
  target: "_blank",
};

/** Whether a URL names its own host, as `https://host` and `//host` do. `mailto:` does not. */
const isExternalUrl = (url: string) => /^(?:https?:)?\/\//iu.test(url);

interface LinkAttributes {
  "aria-description"?: string | undefined;
  download?: unknown;
  rel?: string | undefined;
  target?: string | undefined;
}

/** The attributes for a link to `url`. Those the caller passes win. */
const linkAttributes = (url: string | undefined, props: LinkAttributes) => {
  const external =
    url !== undefined && props.download === undefined && isExternalUrl(url);

  const target =
    props.target ?? (external ? externalLinkAttributes.target : undefined);

  const opensTab = target === externalLinkAttributes.target;

  return {
    "aria-description":
      props["aria-description"] ??
      (opensTab ? externalLinkAttributes["aria-description"] : undefined),
    rel:
      props.rel ??
      (external && opensTab ? externalLinkAttributes.rel : undefined),
    target,
  };
};

export { externalLinkAttributes, isExternalUrl, linkAttributes };
