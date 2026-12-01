import { Icon } from "@effect-directory/ui/components/icon";
import { Link, TargetLink } from "@effect-directory/ui/components/link";
import { FrameRule } from "#components/frame";

const contactEmail = "admin@effect.directory";
const contactSubject = encodeURIComponent("Effect Directory inquiry");

const contactBody = encodeURIComponent(
  "Hi Effect Directory team,\r\n\r\nI'm reaching out about:\r\n\r\nRelevant link (if any):\r\n"
);

export const SiteFooter = () => (
  <footer>
    <FrameRule />
    <div className="frame-container flex flex-col gap-3 py-6 text-caption text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <p>A community project, not affiliated with Effectful Technologies.</p>
      <nav aria-label="Footer">
        <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <li>
            <TargetLink
              // oxlint-disable-next-line shadcn/no-restyle -- TargetLink is unstyled and the footer controls the contact link layout
              className="inline-flex items-center gap-1.5 hover:text-foreground"
              href={`mailto:${contactEmail}?subject=${contactSubject}&body=${contactBody}`}
              reloadDocument
            >
              <Icon name="mail-01" />
              <span className="underline">{contactEmail}</span>
            </TargetLink>
          </li>
          <li className="hover:text-foreground">
            <Link to="/contribute">Contribute</Link>
          </li>
        </ul>
      </nav>
    </div>
  </footer>
);
