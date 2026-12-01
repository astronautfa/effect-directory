import { Button } from "@effect-directory/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
} from "@effect-directory/ui/components/empty";
import { Page } from "#components/frame";

export const NotFound = () => (
  <Page>
    <Empty>
      <EmptyHeader>
        <h1 className="text-title">Page not found</h1>
        <EmptyDescription>
          Nothing is listed at this address. It may have moved, or the entry may
          not exist yet.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row justify-center">
        <Button to="/">Back to the directory</Button>
        <Button
          params={{ collection: "projects" }}
          to="/$collection"
          variant="outline"
        >
          Browse projects
        </Button>
      </EmptyContent>
    </Empty>
  </Page>
);
