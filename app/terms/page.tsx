import type { Metadata } from "next";
import LegalDoc, { type LegalSection } from "@/components/LegalDoc";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Terms of Use" };

const SECTIONS: LegalSection[] = [
  {
    title: "About NoteTypist",
    paragraphs: [
      "NoteTypist is a free hobby project run by one person. It is provided as it is, with no promise that it will always be available, free of errors, or kept the way it is now. We may change it, limit it, or shut it down at any time.",
    ],
  },
  {
    title: "Your account",
    points: [
      "You must be at least 13 years old.",
      "Use an email address that you can read, and keep your password safe.",
      "You are responsible for what happens under your account. Tell us if you think someone else has gotten in.",
    ],
  },
  {
    title: "Your notes and your content",
    paragraphs: [
      "You keep ownership of your documents and your notes.",
      "You give us permission to store your content, to process it (including sending its text to an AI service), and to show it back to you. This permission is only for running NoteTypist.",
      "If you share notes to the public library, you also allow anyone to read and copy them there for studying.",
      "Only upload and share material that you have the right to use: your own notes, material you have permission for, or material that may be used freely.",
    ],
  },
  {
    title: "AI-made notes",
    paragraphs: [
      "The notes are written by AI and can be wrong, incomplete, or oversimplified. Always check them against your original material. NoteTypist is a practice tool, not a replacement for studying your course material, and we are not responsible for how you do on any exam or assignment.",
    ],
  },
  {
    title: "The public library",
    paragraphs: [
      "Shared notes must follow the community rules. Anyone who is logged in can report shared notes. We may hide or remove notes that break the rules, and copies of them. A copy made from the library is for your own studying and cannot be shared again.",
    ],
  },
  {
    title: "What you must not do",
    points: [
      "Upload or share material you do not have the right to share, or anything illegal, hateful, harassing, or sexual.",
      "Share other people's personal information.",
      "Share leaked exams, answer keys, or anything made to help people cheat.",
      "Try to break, overload, or get around the limits or security of the service, or use automated tools to copy the library or to make large numbers of AI requests.",
      "Pretend to be someone else.",
    ],
  },
  {
    title: "Limits on use",
    paragraphs: [
      "The AI runs on free plans, so we may limit how much each person can use it, or pause it, without notice.",
    ],
  },
  {
    title: "Removing content and closing accounts",
    paragraphs: [
      "We may remove content or close accounts that break these terms or put the service or other people at risk. You can stop using NoteTypist at any time, and you can ask us to delete your account as described in the Privacy Policy.",
    ],
  },
  {
    title: "Copyright concerns",
    paragraphs: [
      "If you think something in the library copies your work, use the Report button on the notes, or write to us. Tell us what was copied, where the original is, and give a link to the notes. We will review it and remove the notes if they should not be there.",
    ],
  },
  {
    title: "No warranty, and limits on our responsibility",
    paragraphs: [
      `NoteTypist is provided "as is" and "as available", without promises of any kind. To the extent the law allows, we are not responsible for losses that come from using the app, including lost notes, wrong notes, downtime, or content that other people shared. Please keep your own copy of anything important.`,
      "Nothing in these terms takes away rights that you have by law and that cannot be limited.",
    ],
  },
  {
    title: "Changes to these terms",
    paragraphs: [
      "We may update these terms. We will change the date at the top, and for bigger changes we will tell you on the site. If you keep using NoteTypist after a change, you accept the new terms.",
    ],
  },
  {
    title: "Governing law",
    paragraphs: [`These terms are governed by the laws of ${SITE.country}.`],
  },
];

export default function TermsPage() {
  return (
    <LegalDoc
      title="Terms of Use"
      intro="The rules for using NoteTypist. By creating an account or using the app, you agree to them."
      sections={SECTIONS}
    />
  );
}