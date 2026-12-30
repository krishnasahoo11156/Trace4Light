"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Panel from "@/components/ui/Panel";
import { createClient } from "@/lib/supabase/client";

function sanitizeNextPath(rawNext) {
  if (!rawNext || typeof rawNext !== "string") {
    return "/dashboard";
  }
  if (!rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/dashboard";
  }
  return rawNext;
}

/**
 * Magic-link sign-up / sign-in form using Supabase Auth.
 */
export default function LoginForm({ initialError = "", nextPath = "/dashboard" }) {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [serverError, setServerError] = useState(
    initialError === "auth_callback"
      ? "That sign-in link has expired or could not be verified. Request a new link below."
      : ""
  );
  const [sentToEmail, setSentToEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmed = email.trim();
    setServerError("");

    if (!trimmed) {
      setFieldError("Enter your email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setFieldError("Enter a valid email address.");
      return;
    }

    setFieldError("");
    setLoading(true);

    try {
      const supabase = createClient();
      const safeNext = sanitizeNextPath(nextPath);
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

      const { error } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: {
          emailRedirectTo: redirectTo,
        },
      });

      if (error) {
        setServerError(error.message || "Could not send magic link.");
      } else {
        setSentToEmail(trimmed);
      }
    } catch {
      setServerError("Something went wrong sending the magic link. Try again.");
    } finally {
      setLoading(false);
    }
  }

  if (sentToEmail) {
    return (
      <Panel
        title="Check your email"
        subtitle="We sent a one-time sign-in link to your inbox."
      >
        <div className="flex flex-col gap-[20px]">
          <p className="text-[16px] leading-[1.6] text-ink">
            Open the link sent to{" "}
            <strong className="font-medium">{sentToEmail}</strong> to sign in
            to Trace4Light. New accounts are created automatically.
          </p>

          <hr className="border-sand" />

          <div className="flex flex-wrap items-center justify-between gap-[12px]">
            <span className="text-[14px] text-stone">
              Wrong email or need another link?
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSentToEmail("");
                setServerError("");
              }}
            >
              Use another email
            </Button>
          </div>
        </div>
      </Panel>
    );
  }

  return (
    <Panel
      title="Sign in or create an account"
      subtitle="Enter your email to receive a passwordless magic link."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-[20px]"
      >
        <Input
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="email"
          inputMode="email"
          error={fieldError}
          required
        />

        {serverError ? (
          <p
            role="alert"
            className="text-[14px] leading-[1.45] text-deep-terracotta"
          >
            {serverError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-[12px]">
          <span className="text-[14px] text-stone">
            No password required.
          </span>
          <Button type="submit" variant="primary" loading={loading}>
            Send magic link
          </Button>
        </div>
      </form>
    </Panel>
  );
}
