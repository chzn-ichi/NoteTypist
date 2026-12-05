"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import PasswordInput from "@/components/PasswordInput";

// Where to go after login. Only pages on our own site are allowed.
function readNext(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

function GoogleLogo() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" width="18" height="18">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export default function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // If Google sent the user back with a problem, say so
  const errorParam = useSearchParams().get("error");
  const urlError =
    errorParam === "google"
      ? "Google sign-in did not finish. Please try again."
      : errorParam === "reset"
        ? "That reset link is invalid or has expired. Request a new one, and open it in the same browser where you asked for it."
        : "";
  const shownError = error || urlError;

  async function handleGoogle() {
    setError("");
    setNotice("");
    setGoogleLoading(true);

    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(readNext())}`,
      },
    });

    // On success the browser leaves this page, so we only handle the failure case
    if (error) {
      setError(error.message);
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    const supabase = createClient();
    const { data, error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }
    if (!data.session) {
      setNotice("Check your email to confirm your account, then log in.");
      return;
    }
    setPassword(""); // do not leave the password sitting in the form
    router.push(readNext());
    router.refresh();
  }

  return (
    <div className="nb-card">
      <h1 className="font-heading text-3xl font-bold">
        {mode === "login" ? "Welcome back" : "Create your account"}
      </h1>
      <p className="mt-2 text-muted">
        {mode === "login"
          ? "Log in to save your typing history."
          : "Sign up to save your notes and track your progress."}
      </p>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={googleLoading}
        className="nb-btn nb-btn-row nb-btn-block mt-6"
      >
        <GoogleLogo />
        {googleLoading ? "Opening Google..." : "Continue with Google"}
      </button>

      <div className="my-6 flex items-center gap-3 text-sm text-muted" aria-hidden="true">
        <span className="h-0.5 flex-1 bg-ink/15" />
        or use your email
        <span className="h-0.5 flex-1 bg-ink/15" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Email</span>
          <input
            className="nb-input"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <div>
          <PasswordInput
            label="Password"
            value={password}
            onChange={setPassword}
            minLength={8}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            hint={mode === "signup" ? "At least 8 characters." : undefined}
          />
          {mode === "login" && (
            <p className="mt-2 text-right">
              <Link href="/forgot-password" className="nb-link">
                Forgot password?
              </Link>
            </p>
          )}
        </div>

        {shownError && (
          <p role="alert" className="rounded-lg border-2 border-ink bg-err px-3 py-2 text-sm text-[#111111]">
            {shownError}
          </p>
        )}
        {notice && (
          <p className="rounded-lg border-2 border-ink bg-ok px-3 py-2 text-sm text-[#111111]">
            {notice}
          </p>
        )}

        <button type="submit" disabled={loading} className="nb-btn nb-btn-primary nb-btn-block">
          {loading ? "Please wait..." : mode === "login" ? "Log in" : "Sign up"}
        </button>
      </form>

      <button
        type="button"
        className="mt-5 text-sm font-semibold underline underline-offset-4"
        onClick={() => {
          setMode(mode === "login" ? "signup" : "login");
          setError("");
          setNotice("");
        }}
      >
        {mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
      </button>

      <p className="mt-6 text-sm text-muted">
        By continuing, you agree to the{" "}
        <Link
          href="/terms"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold underline underline-offset-4"
        >
          Terms of Use
        </Link>{" "}
        and the{" "}
        <Link
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold underline underline-offset-4"
        >
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}