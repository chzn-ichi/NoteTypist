"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import PasswordInput from "@/components/PasswordInput";
import { createClient } from "@/lib/supabase/client";

type Step = "email" | "code" | "password" | "done";

const RESEND_SECONDS = 60;

export default function ForgotPasswordForm() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const finished = useRef(false);

  // Counts the wait before "send again" down, one second at a time
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function resetAll() {
    setStep("email");
    setEmail("");
    setCode("");
    setPassword("");
    setConfirm("");
    setError("");
    setNotice("");
    setLoading(false);
    setCooldown(0);
  }

  // After finishing, when this page gets hidden by navigating away, start fresh for next time
  useLayoutEffect(() => {
    return () => {
      if (finished.current) {
        finished.current = false;
        resetAll();
      }
    };
  }, []);

  // Step 1 (and "send again"): ask Supabase to email a code
  async function sendCode(e?: React.FormEvent<HTMLFormElement>, again = false) {
    e?.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    const { error } = await createClient().auth.resetPasswordForEmail(email.trim());

    setLoading(false);

    if (error) {
      setError(
        error.status === 429 || error.code === "over_email_send_rate_limit"
          ? "Too many requests. Please wait a minute and try again."
          : "Could not send the email. Please try again in a few minutes."
      );
      return;
    }
    setCode("");
    setCooldown(RESEND_SECONDS);
    if (again) setNotice("We sent a new code.");
    setStep("code");
  }

  // Step 2: check the code. If it is right, Supabase logs the user in for a moment.
  async function verifyCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error } = await createClient().auth.verifyOtp({
      email: email.trim(),
      token: code,
      type: "recovery",
    });

    setLoading(false);

    if (error) {
      setError("That code is not right, or it has expired. Check it and try again, or send a new one.");
      return;
    }
    setStep("password");
  }

  // Step 3: save the new password
  async function savePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }

    setLoading(true);
    const { error } = await createClient().auth.updateUser({ password });
    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }
    finished.current = true;
    setPassword("");
    setConfirm("");
    setStep("done");
  }

  const errorBox = error && (
    <p role="alert" className="rounded-lg border-2 border-ink bg-err px-3 py-2 text-sm text-[#111111]">
      {error}
    </p>
  );

  // ---------- Done ----------
  if (step === "done") {
    return (
      <div className="nb-card">
        <h1 className="font-heading text-3xl font-bold">Password updated</h1>
        <p className="mt-3 text-muted">Your new password is saved, and you are logged in.</p>
        <Link href="/" className="nb-btn nb-btn-primary mt-6">
          Continue
        </Link>
      </div>
    );
  }

  // ---------- Step 3: new password ----------
  if (step === "password") {
    return (
      <div className="nb-card">
        <h1 className="font-heading text-3xl font-bold">Choose a new password</h1>
        <p className="mt-2 text-muted">Use at least 8 characters.</p>

        <form onSubmit={savePassword} className="mt-6 space-y-4">
          <PasswordInput
            label="New password"
            value={password}
            onChange={setPassword}
            minLength={8}
            autoComplete="new-password"
          />
          <PasswordInput
            label="Confirm new password"
            value={confirm}
            onChange={setConfirm}
            minLength={8}
            autoComplete="new-password"
          />
          {errorBox}
          <button type="submit" disabled={loading} className="nb-btn nb-btn-primary nb-btn-block">
            {loading ? "Saving..." : "Save new password"}
          </button>
        </form>
      </div>
    );
  }

  // ---------- Step 2: the code ----------
  if (step === "code") {
    return (
      <div className="nb-card">
        <h1 className="font-heading text-3xl font-bold">Enter the code</h1>
        <p className="mt-3 text-muted">
          If an account exists for <b className="text-ink">{email.trim()}</b>, we sent it a code. It can
          take a few minutes, so look in your spam folder too. The code works for one hour.
        </p>

        <form onSubmit={verifyCode} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Code from the email</span>
            <input
              className="nb-input"
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "1.5rem",
                letterSpacing: "0.3em",
                textAlign: "center",
              }}
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              minLength={6}
              maxLength={10}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </label>

          {notice && (
            <p role="status" className="rounded-lg border-2 border-ink bg-ok px-3 py-2 text-sm text-[#111111]">
              {notice}
            </p>
          )}
          {errorBox}

          <button
            type="submit"
            disabled={loading || code.length < 6}
            className="nb-btn nb-btn-primary nb-btn-block"
          >
            {loading ? "Checking..." : "Verify code"}
          </button>
        </form>

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
          <button
            type="button"
            className="nb-link"
            disabled={cooldown > 0 || loading}
            onClick={() => sendCode(undefined, true)}
          >
            {cooldown > 0 ? `Send again in ${cooldown}s` : "Send a new code"}
          </button>
          <button
            type="button"
            className="nb-link"
            onClick={() => {
              setStep("email");
              setError("");
              setNotice("");
            }}
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  // ---------- Step 1: the email ----------
  return (
    <div className="nb-card">
      <h1 className="font-heading text-3xl font-bold">Forgot your password?</h1>
      <p className="mt-2 text-muted">Enter your email and we will send you a code to reset it.</p>

      <form onSubmit={sendCode} className="mt-6 space-y-4">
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
        {errorBox}
        <button type="submit" disabled={loading} className="nb-btn nb-btn-primary nb-btn-block">
          {loading ? "Sending..." : "Send code"}
        </button>
      </form>
    </div>
  );
}