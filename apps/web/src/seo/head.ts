/** Metadata for a page's `<head>`. */
import {
  collectionInfo,
  entryLinks,
  entryPath,
  homeInfo,
  imagePath,
  markdownPath,
} from "#content/collections";
import type { Entry } from "#content/entry-schema";
import { absoluteUrl, site } from "#site";

export const imageSize = { height: 630, width: 1200 } as const;

export const pageTitle = (title: string) => `${title} · ${site.name}`;

type JsonLdValue =
  | string
  | number
  | undefined
  | JsonLd
  | readonly JsonLdValue[];

export interface JsonLd {
  readonly [property: string]: JsonLdValue;
}

export interface HeadInput {
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly type?: "article" | "website";
  readonly jsonLd?: readonly JsonLd[];
}

// `<` is escaped so no front matter value can close the script element.
export const serializeJsonLd = (data: JsonLd) =>
  JSON.stringify(data).replaceAll("<", String.raw`<`);

export const pageHead = ({
  path,
  title,
  description,
  type = "website",
  jsonLd = [],
}: HeadInput) => {
  const documentTitle = path === "/" ? title : pageTitle(title);
  const url = absoluteUrl(path);
  const image = absoluteUrl(imagePath(path));
  const imageAlt = `${title}. ${description}`;

  return {
    links: [
      { href: url, rel: "canonical" },
      {
        href: absoluteUrl(markdownPath(path)),
        rel: "alternate",
        title: "Markdown",
        type: "text/markdown",
      },
    ],
    meta: [
      { title: documentTitle },
      { content: description, name: "description" },
      { content: title, property: "og:title" },
      { content: description, property: "og:description" },
      { content: type, property: "og:type" },
      { content: url, property: "og:url" },
      { content: site.name, property: "og:site_name" },
      { content: "en_US", property: "og:locale" },
      { content: image, property: "og:image" },
      { content: "image/png", property: "og:image:type" },
      { content: String(imageSize.width), property: "og:image:width" },
      { content: String(imageSize.height), property: "og:image:height" },
      { content: imageAlt, property: "og:image:alt" },
      { content: "summary_large_image", name: "twitter:card" },
      { content: title, name: "twitter:title" },
      { content: description, name: "twitter:description" },
      { content: image, name: "twitter:image" },
      { content: imageAlt, name: "twitter:image:alt" },
    ],
    scripts: jsonLd.map((data) => ({
      children: serializeJsonLd(data),
      type: "application/ld+json",
    })),
  };
};

const context = "https://schema.org";

export const breadcrumbJsonLd = (
  trail: readonly { readonly name: string; readonly path: string }[]
) =>
  ({
    "@context": context,
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...trail].map(
      (crumb, index) => ({
        "@type": "ListItem",
        item: absoluteUrl(crumb.path),
        name: crumb.name,
        position: index + 1,
      })
    ),
  }) satisfies JsonLd;

export const websiteJsonLd = () =>
  ({
    "@context": context,
    "@type": "WebSite",
    description: homeInfo.description,
    name: site.name,
    potentialAction: {
      "@type": "SearchAction",
      "query-input": "required name=query",
      target: `${absoluteUrl("/projects")}?q={query}`,
    },
    url: absoluteUrl("/"),
  }) satisfies JsonLd;

export const collectionJsonLd = (
  collection: keyof typeof collectionInfo,
  entries: readonly Entry[]
) =>
  ({
    "@context": context,
    "@type": "CollectionPage",
    description: collectionInfo[collection].description,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: entries.map((entry, index) => ({
        "@type": "ListItem",
        name: entry.title,
        position: index + 1,
        url: absoluteUrl(entryPath(entry)),
      })),
      numberOfItems: entries.length,
    },
    name: collectionInfo[collection].title,
    url: absoluteUrl(`/${collection}`),
  }) satisfies JsonLd;

const entryType = {
  "built-with-effect": "SoftwareApplication",
  community: "WebPage",
  projects: "SoftwareSourceCode",
  tools: "SoftwareApplication",
  tutorials: "TechArticle",
} as const;

export const entryJsonLd = (entry: Entry) => {
  const path = entryPath(entry);

  const shared = {
    "@context": context,
    "@type": entryType[entry.collection],
    description: entry.description,
    headline: entry.title,
    image: absoluteUrl(imagePath(path)),
    keywords: entry.tags.join(", "),
    name: entry.title,
    url: absoluteUrl(path),
  };

  const sameAs = entryLinks(entry).map((link) => link.href);

  switch (entry.collection) {
    case "projects": {
      return {
        ...shared,
        codeRepository: entry.repository,
        dateCreated: entry.createdAt,
        license: entry.license,
        maintainer: { "@type": "Organization", name: entry.maintainer },
        programmingLanguage: "TypeScript",
        sameAs,
      } satisfies JsonLd;
    }

    case "tools": {
      return {
        ...shared,
        applicationCategory: "DeveloperApplication",
        license: entry.license,
        maintainer: { "@type": "Organization", name: entry.maintainer },
        sameAs,
      } satisfies JsonLd;
    }

    case "tutorials": {
      return {
        ...shared,
        author: { "@type": "Person", name: entry.author },
        dateModified: entry.addedAt,
        isBasedOn: entry.url,
        proficiencyLevel: entry.level,
      } satisfies JsonLd;
    }

    case "built-with-effect": {
      return {
        ...shared,
        sameAs: [
          entry.url,
          ...(entry.repository === undefined ? [] : [entry.repository]),
        ],
      } satisfies JsonLd;
    }

    case "community": {
      return { ...shared, sameAs } satisfies JsonLd;
    }

    default: {
      return entry satisfies never;
    }
  }
};
