import ForgotPasswordForm from "@/components/ForgotPasswordForm";
import Page from "@/components/Page";

export default function ForgotPasswordPage() {
  return (
    <Page narrow back={{ href: "/login", label: "Back to log in" }}>
      <ForgotPasswordForm />
    </Page>
  );
}