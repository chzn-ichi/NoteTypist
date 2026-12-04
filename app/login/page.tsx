import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";
import Page from "@/components/Page";

export default function LoginPage() {
  return (
    <Page narrow back={{ href: "/", label: "Back to home" }}>
      <Suspense
        fallback={
          <div className="nb-card">
            <p className="text-muted">Loading...</p>
          </div>
        }
      >
        <AuthForm />
      </Suspense>
    </Page>
  );
}