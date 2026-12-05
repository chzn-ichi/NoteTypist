import type { Metadata } from "next";
import LegalDoc, { type LegalSection } from "@/components/LegalDoc";

export const metadata: Metadata = { title: "Privacy Policy" };

const SECTIONS: LegalSection[] = [
  {
    title: "Who runs NoteTypist",
    paragraphs: [
      `NoteTypist is a free hobby project run by one person. In this policy, "we" means that person.`,
      "This page explains, in plain language, what information the app uses and why. If anything is unclear, write to us.",
    ],
  },
  {
    title: "What we collect",
    points: [
      "Your account: your email address and a password, or the email and basic profile details (such as your name and picture) that Google shares when you sign in with Google. We never see your password, because our login provider stores it in scrambled form.",
      "Your notes: the titles, the text of each part, and the key terms we pick out for it.",
      "Your typing activity: the speed, accuracy and time of each finished session, the keys you miss most, and which note you typed.",
      "Sharing and reports: what you choose to put in the public library, and any reports you send, with the reason and details you write.",
      "Technical information: our hosting and email providers keep ordinary technical records, such as IP addresses and the times of requests, to run and protect their services.",
    ],
  },
  {
    title: "What we do not keep",
    paragraphs: [
      "The original files you upload and the text you paste as study material are not saved in our database. A file is read inside your browser, and only its text is sent on when you ask us to plan or write notes. Our server uses that text to make your notes and does not keep it.",
      "If you are asked to log in after filling in the Create notes form, a temporary copy of your text is held in your browser's session storage so it is still there when you come back. It is removed once it is used, or when you close the tab.",
    ],
  },
  {
    title: "How we use your information",
    points: [
      "To run the app and keep you logged in.",
      "To turn your documents into notes.",
      "To show your history, and to size your notes to your typing speed, based on your recent sessions.",
      "To run the public library and look at reports.",
      "To send emails you ask for, such as password reset codes.",
      "To keep the service safe and prevent abuse.",
    ],
    paragraphs: ["We do not sell your information, and there is no advertising in NoteTypist."],
  },
  {
    title: "AI and your documents",
    paragraphs: [
      "To make your notes, we send the text of your document, and your settings, to Google's Gemini API. We use a free plan. On free plans, Google may use the content it receives to improve its products. Please read Google's own terms for the details.",
      "Because of this, do not upload anything private or sensitive, such as personal details, grades, or confidential material that you are not allowed to share. We do not send your name, email or account details to the AI service.",
    ],
  },
  {
    title: "Other companies that handle your data",
    points: [
      "Supabase stores our database and handles logins.",
      "Vercel hosts the website.",
      "Google runs the AI service, and Google sign-in if you choose it.",
      "Brevo sends our emails, such as password reset codes. It receives your email address and the message.",
    ],
    paragraphs: [
      "These companies have their own privacy policies, and they may process data in other countries. We do not currently use advertising or analytics trackers. If that changes, we will update this page.",
    ],
  },
  {
    title: "What other people can see",
    points: [
      "Everything is private by default.",
      "If you share a set to the public library, anyone, even without an account, can see its title, subject, description and notes, and how many times it was copied. Your email and name are not shown.",
      "People can copy shared notes into their own accounts. If you later stop sharing or delete your set, copies that were already made stay with the people who made them, unless the notes broke our community rules.",
      "Reports are seen only by us.",
    ],
  },
  {
    title: "Cookies and local storage",
    paragraphs: [
      "We use only what the app needs: a login cookie that keeps you signed in, a saved theme choice (light or dark) on your device, and the temporary draft described above. We do not use tracking or advertising cookies.",
    ],
  },
  {
    title: "How long we keep it",
    points: [
      "Your notes and history stay until you delete them or your account.",
      "Deleting a set in My notes removes its notes. Your typing history stays.",
      "To delete your account and everything linked to it, such as your notes, history and reports you sent, email us. Notes you had shared are removed from the library too. Our providers may keep backups for a short time after that.",
    ],
  },
  {
    title: "Your choices",
    paragraphs: [
      "You can delete your notes, stop sharing, or change your password at any time in the app. You can also ask us for a copy of your data, to correct it, or to delete it. Depending on where you live, you may have legal rights over your data, and we will respect them. Write to us to use any of these.",
    ],
  },
  {
    title: "Children",
    paragraphs: [
      "NoteTypist is not meant for children under 13, and we do not knowingly collect their information. If you are a minor, ask a parent or guardian before using it.",
    ],
  },
  {
    title: "Security",
    paragraphs: [
      "We use standard protections: connections are encrypted, and the database is set up so each person can reach only their own private data. No service is perfectly secure, so please use a strong password that you do not use anywhere else.",
    ],
  },
  {
    title: "Changes to this policy",
    paragraphs: [
      "If we change this policy, we will update the date at the top. For bigger changes, we will tell you on the site.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalDoc
      title="Privacy Policy"
      intro="What NoteTypist knows about you, why, and what you can do about it."
      sections={SECTIONS}
    />
  );
}