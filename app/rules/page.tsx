import Page from "@/components/Page";

// CHANGE THIS to an email address where you can be reached
const CONTACT = "awiten.chosengrace@gmail.com";

const SECTIONS = [
  {
    title: "What you can share",
    points: [
      "Notes made from your own class notes, lessons and study material.",
      "Notes from material that is in the public domain, openly licensed, or that you have permission to share.",
      "Notes written in your own words, as short and clear study summaries.",
    ],
  },
  {
    title: "What you cannot share",
    points: [
      "Text copied from textbooks, paid courses, or other material that belongs to someone else.",
      "Leaked exams, answer keys, or anything that helps people cheat.",
      "Personal information, such as names, phone numbers, emails, student IDs, or grades.",
      "Offensive, hateful, harassing, or sexual content.",
      "Spam, advertising, or anything that is not study material.",
    ],
  },
  {
    title: "Copies",
    points: [
      "Copying a set from the library gives you your own copy to type and keep for yourself.",
      "A copy cannot be shared to the library again.",
      "If the original is deleted or made private, copies that were already made stay with the people who made them, unless the notes broke these rules.",
    ],
  },
  {
    title: "Reports and removal",
    points: [
      "Anyone who is logged in can report shared notes.",
      "Notes reported by several different people are hidden automatically until they are reviewed.",
      "We may hide or remove notes that break these rules, including copies of them, and we may remove accounts that break them repeatedly.",
      "You can stop sharing or delete your notes at any time.",
    ],
  },
  {
    title: "If something of yours was shared without permission",
    points: [
      "Use the Report button on the notes and choose the copyright reason, or write to us at the address below.",
      "Tell us what was copied and where the original is, and include a link to the notes in our library.",
      "We will review it and remove the notes if they should not be there.",
    ],
  },
];

export default function RulesPage() {
  return (
    <Page back={{ href: "/library", label: "Back to library" }}>
      <h1 className="font-heading text-4xl font-bold">Community rules</h1>
      <p className="mb-10 mt-2 text-muted">
        The library only works if people can trust what is in it. Please keep these in mind before
        you share or report notes.
      </p>

      <div className="space-y-8">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="font-heading text-xl font-bold">{section.title}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-6">
              {section.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}

        <section>
          <h2 className="font-heading text-xl font-bold">Contact</h2>
          <p className="mt-3">
            Questions, takedown requests, or problems:{" "}
            <a href={`mailto:${CONTACT}`} className="font-semibold underline underline-offset-4">
              {CONTACT}
            </a>
          </p>
        </section>
      </div>
    </Page>
  );
}