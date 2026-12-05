import Link from "next/link";
import { SITE } from "@/lib/site";

export default function SiteFooter() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t-2 border-ink/15 py-8 text-sm text-muted">
      <p>
        {SITE.name}: {SITE.tagline}
      </p>
      <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2">
        <Link href="/rules" className="nb-link">
          Community rules
        </Link>
        <Link href="/terms" className="nb-link">
          Terms
        </Link>
        <Link href="/privacy" className="nb-link">
          Privacy
        </Link>
      </nav>
    </footer>
  );
}