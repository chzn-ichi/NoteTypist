import Link from "next/link";
import LibraryList from "@/components/LibraryList";
import Page from "@/components/Page";

export default function LibraryPage() {
  return (
    <Page back={{ href: "/", label: "Back to home" }}>
      <h1 className="font-heading text-4xl font-bold">Public library</h1>
      <p className="mt-2 text-muted">
        Notes that other students chose to share. Find your topic, then copy it to your own notes
        to type it.
      </p>
      <p className="mb-8 mt-2 text-sm">
        <Link href="/rules" className="nb-link">
          Community rules
        </Link>
      </p>
      <LibraryList />
    </Page>
  );
}