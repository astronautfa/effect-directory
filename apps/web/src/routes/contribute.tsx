import { Button } from "@effect-directory/ui/components/button";
import { Icon } from "@effect-directory/ui/components/icon";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { Page } from "../components/frame.tsx";
import { CopyMarkdown, MarkdownLink } from "../components/page-actions.tsx";
import { Prose } from "../components/prose.tsx";
import { loadPage } from "../content/catalog.ts";
import { editUrl, entryPath, markdownPath } from "../content/collections.ts";
import { breadcrumbJsonLd, pageHead } from "../seo/head.ts";

const Contribute = () => {
  const { entry, tree } = Route.useLoaderData();
  const markdown = markdownPath(entryPath(entry));

  return (
    <Page>
      <article className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <header className="flex flex-col gap-3">
          <h1 className="text-display">{entry.title}</h1>
          <p className="text-body text-muted-foreground">{entry.description}</p>
          <div className="flex flex-wrap gap-1">
            <MarkdownLink href={markdown} />
            <CopyMarkdown href={markdown} />
            <Button href={editUrl(entry)} size="sm" variant="ghost">
              <Icon data-icon="inline-start" name="pencil" />
              Edit on GitHub
            </Button>
          </div>
        </header>
        <Prose tree={tree} />
      </article>
    </Page>
  );
};

export const Route = createFileRoute("/contribute")({
  component: Contribute,
  loader: async () => {
    const page = await loadPage("contribute");

    if (page === undefined) {
      // oxlint-disable-next-line typescript/only-throw-error -- TanStack Router signals a 404 by throwing this
      throw notFound();
    }

    return page;
  },
  head: ({ loaderData }) => {
    if (loaderData === undefined) {
      return {};
    }

    const { entry } = loaderData;
    const path = entryPath(entry);

    return pageHead({
      path,
      description: entry.description,
      jsonLd: [breadcrumbJsonLd([{ name: entry.title, path }])],
      title: entry.title,
    });
  },
});
