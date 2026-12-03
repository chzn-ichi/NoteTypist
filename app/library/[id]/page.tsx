import { Suspense } from "react";
import LibrarySet from "@/components/LibrarySet";
import Page from "@/components/Page";

type Params = Promise<{ id: string }>;

export default function LibrarySetPage({ params }: { params: Params }) {
  return (
    <Page back={{ href: "/library", label: "Back to library" }}>
      <Suspense fallback={<p className="text-muted">Loading...</p>}>
        <LibraryContent params={params} />
      </Suspense>
    </Page>
  );
}

async function LibraryContent({ params }: { params: Params }) {
  const { id } = await params;
  return <LibrarySet setId={id} />;
}