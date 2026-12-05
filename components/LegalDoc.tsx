import Page from "@/components/Page";
import { SITE } from "@/lib/site";

export type LegalSection = {
  title: string;
  paragraphs?: string[];
  points?: string[];
};

type Props = {
  title: string;
  intro: string;
  sections: LegalSection[];
};

export default function LegalDoc({ title, intro, sections }: Props) {
  return (
    <Page back={{ href: "/", label: "Back to home" }}>
      <h1 className="font-heading text-4xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated: {SITE.legalUpdated}</p>
      <p className="mb-10 mt-4 text-lg text-muted">{intro}</p>

      <div className="space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="font-heading text-xl font-bold">{section.title}</h2>
            {section.paragraphs?.map((p) => (
              <p key={p} className="mt-3">
                {p}
              </p>
            ))}
            {section.points && (
              <ul className="mt-3 list-disc space-y-2 pl-6">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section>
          <h2 className="font-heading text-xl font-bold">Contact</h2>
          <p className="mt-3">
            Questions, requests, or problems:{" "}
            <a
              href={`mailto:${SITE.contact}`}
              className="font-semibold underline underline-offset-4"
            >
              {SITE.contact}
            </a>
          </p>
        </section>
      </div>
    </Page>
  );
}