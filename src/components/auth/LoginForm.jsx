"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Panel from "@/components/ui/Panel";
import { createClient } from "@/lib/supabase/client";

const COOLDOWN_SECONDS = 60;

function sanitizeNextPath(rawNext) {
  if (!rawNext || typeof rawNext !== "string") {
    return "/dashboard";
  }
  if (!rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/dashboard";
  }
  return rawNext;
}

function formatAuthError(error) {
  const status = error?.status;
  const code = String(error?.code || "").toLowerCase();
  const message = String(error?.message || "").toLowerCase();

  if (
    status === 429 ||
    code.includes("rate_limit") ||
    message.includes("rate limit") ||
    message.includes("too many")
  ) {
    return "Too many emails requested. Please try again later.";
  }

  if (
    code.includes("invalid_email") ||
    message.includes("invalid email") ||
    message.includes("unable to validate email")
  ) {
    return "Enter a valid email address.";
  }

  if (message.includes("network") || message.includes("fetch")) {
    return "Could not reach the sign-in service. Check your connection and try again.";
  }

  return "Could not send the sign-in link right now. Please try again.";
}

/**
 * Magic-link sign-up / sign-in form using Supabase Auth with friendly errors
 * and a persistent 60-second resend cooldown.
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
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [loading, setLoading] = useState(false);

  const isCoolingDown = cooldownSeconds > 0;

  useEffect(() => {
    if (!isCoolingDown) {
      return undefined;
    }

    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isCoolingDown]);

  async function sendMagicLink(targetEmail) {
    if (cooldownSeconds > 0 || loading) {
      return false;
    }

    setServerError("");
    setLoading(true);

    try {
      const supabase = createClient();
      const safeNext = sanitizeNextPath(nextPath);
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

      const { error } = await supabase.auth.signInWithOtp({
        email: targetEmail,
        options: {
          emailRedirectTo: redirectTo,
        },
      });

      if (error) {
        setServerError(formatAuthError(error));
        return false;
      }

      setSentToEmail(targetEmail);
      setCooldownSeconds(COOLDOWN_SECONDS);
      return true;
    } catch {
      setServerError(
        "Could not send the sign-in link right now. Please try again."
      );
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isCoolingDown || loading) {
      return;
    }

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
    await sendMagicLink(trimmed);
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

          {serverError ? (
            <p
              role="alert"
              className="text-[14px] leading-[1.45] text-deep-terracotta"
            >
              {serverError}
            </p>
          ) : null}

          <hr className="border-sand" />

          <div className="flex flex-wrap items-center justify-between gap-[12px]">
            <Button
              variant="ghost"
              size="sm"
              disabled={loading}
              onClick={() => {
                setSentToEmail("");
                setServerError("");
              }}
            >
              Use another email
            </Button>

            <Button
              variant="secondary"
              size="sm"
              loading={loading}
              disabled={isCoolingDown}
              onClick={() => sendMagicLink(sentToEmail)}
              className="min-w-[152px] tabular-nums"
            >
              {isCoolingDown
                ? `Resend in ${cooldownSeconds}s`
                : "Resend magic link"}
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
          <Button
            type="submit"
            variant="primary"
            loading={loading}
            disabled={isCoolingDown}
            className="min-w-[164px] tabular-nums"
          >
            {isCoolingDown
              ? `Wait ${cooldownSeconds}s`
              : "Send magic link"}
          </Button>
        </div>
      </form>
    </Panel>
  );
}
