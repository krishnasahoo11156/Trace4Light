"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Panel from "@/components/ui/Panel";
import { createClient } from "@/lib/supabase/client";

const COOLDOWN_SECONDS = 60;
const MIN_PASSWORD_LENGTH = 8;

function sanitizeNextPath(rawNext) {
  if (!rawNext || typeof rawNext !== "string") {
    return "/dashboard";
  }
  if (!rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/dashboard";
  }
  return rawNext;
}

function isNetworkOrServerError(error) {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return true;
  }
  const status = Number(error?.status || 0);
  if (status >= 500) {
    return true;
  }
  const name = String(error?.name || "").toLowerCase();
  const message = String(error?.message || "").toLowerCase();
  return (
    name === "authretryablefetcherror" ||
    message.includes("failed to fetch") ||
    message.includes("network") ||
    message.includes("fetch") ||
    message.includes("load failed")
  );
}

function isRateLimitError(error) {
  const status = Number(error?.status || 0);
  const code = String(error?.code || "").toLowerCase();
  const message = String(error?.message || "").toLowerCase();
  return (
    status === 429 ||
    code.includes("rate_limit") ||
    code.includes("too_many") ||
    message.includes("rate limit") ||
    message.includes("too many")
  );
}

function mapInitialCallbackError(initialError) {
  if (initialError === "oauth_cancelled") {
    return "Sign-in was cancelled. You can try again below.";
  }
  if (initialError === "oauth_failed") {
    return "Could not complete sign-in. Please try again.";
  }
  return "";
}

/**
 * Email + password, GitHub, and Google OAuth Sign in / Create account form.
 */
export default function LoginForm({
  initialError = "",
  nextPath = "/dashboard",
  embedded = false,
}) {
  const router = useRouter();

  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [serverError, setServerError] = useState(() =>
    mapInitialCallbackError(initialError)
  );
  const [infoNotice, setInfoNotice] = useState("");

  const [loading, setLoading] = useState(false);
  const [oauthProvider, setOauthProvider] = useState(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const inFlightRef = useRef(false);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const isCoolingDown = cooldownSeconds > 0;
  const isBusy = loading || Boolean(oauthProvider);
  const isSignUp = mode === "signup";

  useEffect(() => {
    if (!isCoolingDown) {
      return undefined;
    }

    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isCoolingDown]);

  function switchMode(nextMode) {
    if (nextMode === mode || inFlightRef.current || isBusy) {
      return;
    }
    setMode(nextMode);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setEmailError("");
    setPasswordError("");
    setConfirmError("");
    setServerError("");
    setInfoNotice("");
  }

  function validateInputs() {
    const trimmedEmail = email.trim();
    let nextEmailError = "";
    let nextPasswordError = "";
    let nextConfirmError = "";

    if (!trimmedEmail) {
      nextEmailError = "Enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextEmailError = "Enter a valid email address.";
    }

    if (!password) {
      nextPasswordError = "Enter your password.";
    } else if (isSignUp && password.length < MIN_PASSWORD_LENGTH) {
      nextPasswordError = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }

    if (isSignUp) {
      if (!confirmPassword) {
        nextConfirmError = "Confirm your password.";
      } else if (confirmPassword !== password) {
        nextConfirmError = "Passwords do not match.";
      }
    }

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setConfirmError(nextConfirmError);

    if (nextEmailError) {
      emailRef.current?.focus();
      return null;
    }
    if (nextPasswordError) {
      passwordRef.current?.focus();
      return null;
    }
    if (nextConfirmError) {
      confirmRef.current?.focus();
      return null;
    }

    return trimmedEmail;
  }

  async function handleOAuthSignIn(provider) {
    if (inFlightRef.current || isBusy || isCoolingDown) {
      return;
    }

    const providerLabel = provider === "google" ? "Google" : "GitHub";
    setServerError("");
    setInfoNotice("");
    inFlightRef.current = true;
    setOauthProvider(provider);

    try {
      const supabase = createClient();
      const safeNext = sanitizeNextPath(nextPath);
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
        },
      });

      if (error) {
        inFlightRef.current = false;
        setOauthProvider(null);

        if (isRateLimitError(error)) {
          setServerError("Too many attempts. Please wait and try again.");
          setCooldownSeconds(COOLDOWN_SECONDS);
        } else if (isNetworkOrServerError(error)) {
          setServerError(
            "Couldn't connect. Check your internet and try again."
          );
        } else {
          setServerError(
            `Could not start ${providerLabel} sign-in. Please try again.`
          );
        }
      }
    } catch {
      inFlightRef.current = false;
      setOauthProvider(null);
      setServerError("Couldn't connect. Check your internet and try again.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (inFlightRef.current || isBusy || isCoolingDown) {
      return;
    }

    setServerError("");
    setInfoNotice("");

    const trimmedEmail = validateInputs();
    if (!trimmedEmail) {
      return;
    }

    if (trimmedEmail !== email) {
      setEmail(trimmedEmail);
    }

    inFlightRef.current = true;
    setLoading(true);

    try {
      const supabase = createClient();
      const safeNext = sanitizeNextPath(nextPath);

      if (!isSignUp) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          if (isRateLimitError(error)) {
            setServerError("Too many attempts. Please wait and try again.");
            setCooldownSeconds(COOLDOWN_SECONDS);
          } else if (isNetworkOrServerError(error)) {
            setServerError(
              "Couldn't connect. Check your internet and try again."
            );
          } else {
            const code = String(error.code || "").toLowerCase();
            const message = String(error.message || "").toLowerCase();
            if (
              code === "email_provider_disabled" ||
              message.includes("email logins are disabled") ||
              message.includes("email signups are disabled")
            ) {
              setServerError(
                "Email sign-in is currently disabled in Supabase settings."
              );
            } else if (
              code === "email_not_confirmed" ||
              message.includes("email not confirmed")
            ) {
              setServerError("This account isn't confirmed yet.");
            } else {
              setServerError("Email or password is incorrect.");
            }
          }
          return;
        }

        if (data?.session || data?.user) {
          router.replace(safeNext);
          router.refresh();
        }
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
      });

      if (error) {
        if (isRateLimitError(error)) {
          setServerError("Too many attempts. Please wait and try again.");
          setCooldownSeconds(COOLDOWN_SECONDS);
        } else if (isNetworkOrServerError(error)) {
          setServerError(
            "Couldn't connect. Check your internet and try again."
          );
        } else {
          const code = String(error.code || "").toLowerCase();
          const message = String(error.message || "").toLowerCase();
          if (
            code === "email_provider_disabled" ||
            message.includes("email logins are disabled") ||
            message.includes("email signups are disabled")
          ) {
            setServerError(
              "Email sign-ups are disabled because the Email provider is turned off in Supabase."
            );
          } else if (
            code === "signup_disabled" ||
            message.includes("signups not allowed")
          ) {
            setServerError(
              "New account sign-ups are currently disabled in Supabase settings."
            );
          } else if (
            code === "user_already_exists" ||
            message.includes("already registered") ||
            message.includes("already exists")
          ) {
            setServerError(
              "An account may already exist. Try signing in."
            );
          } else if (
            code === "weak_password" ||
            message.includes("weak") ||
            message.includes("at least")
          ) {
            setPasswordError(
              `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
            );
            passwordRef.current?.focus();
          } else {
            setServerError("Could not create account. Please try again.");
          }
        }
        return;
      }

      if (data?.session) {
        router.replace(safeNext);
        router.refresh();
        return;
      }

      if (
        data?.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setServerError("An account may already exist. Try signing in.");
        return;
      }

      setPassword("");
      setConfirmPassword("");
      setInfoNotice(
        "Account created, but email confirmation is required before you can sign in."
      );
    } catch {
      setServerError("Couldn't connect. Check your internet and try again.");
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }

  const formHeader = (
    <header className="flex flex-col gap-[4px] border-b border-sand pb-[16px]">
      <h2 className="font-heading text-[clamp(24px,2.4vw,28px)] font-normal leading-[1.2] text-ink">
        {isSignUp ? "Create account" : "Sign in"}
      </h2>
      <p className="min-h-[42px] text-[14px] leading-[1.45] text-stone">
        {isSignUp
          ? "Create an account with Google, GitHub, or your email and a password."
          : "Sign in with Google, GitHub, or your email and password."}
      </p>
    </header>
  );

  const formBody = (
    <div className="flex flex-col gap-[16px]">
      <form
        method="post"
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-[14px]"
      >
        <Input
          ref={emailRef}
          label="Email address"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (emailError) {
              setEmailError("");
            }
          }}
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="email"
          inputMode="email"
          error={emailError}
          disabled={isBusy}
          required
        />

        <Input
          ref={passwordRef}
          label="Password"
          type={showPassword ? "text" : "password"}
          placeholder={
            isSignUp
              ? `At least ${MIN_PASSWORD_LENGTH} characters`
              : "Enter password"
          }
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (passwordError) {
              setPasswordError("");
            }
          }}
          autoComplete={isSignUp ? "new-password" : "current-password"}
          error={passwordError}
          disabled={isBusy}
          required
          endAdornment={
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((prev) => !prev)}
              className="t4l-hover-tint inline-flex min-h-[36px] min-w-[44px] cursor-pointer items-center justify-center rounded-control px-[10px] text-[14px] font-medium text-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          }
        />

        {/* Fixed-height slot so toggling Sign in <-> Create account never changes card height */}
        <div className="flex min-h-[100px] flex-col justify-between">
          {isSignUp ? (
            <div className="t4l-fade-180 flex flex-col gap-[10px]">
              <p className="text-[14px] leading-[1.4] text-stone">
                Minimum {MIN_PASSWORD_LENGTH} characters required.
              </p>

              <Input
                ref={confirmRef}
                label="Confirm password"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  if (confirmError) {
                    setConfirmError("");
                  }
                }}
                autoComplete="new-password"
                error={confirmError}
                disabled={isBusy}
                required
                endAdornment={
                  <button
                    type="button"
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                    aria-pressed={showConfirmPassword}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="t4l-hover-tint inline-flex min-h-[36px] min-w-[44px] cursor-pointer items-center justify-center rounded-control px-[10px] text-[14px] font-medium text-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                }
              />
            </div>
          ) : (
            <div className="t4l-fade-180 my-auto rounded-control border border-sand bg-cream/70 px-[14px] py-[12px] text-[14px] leading-[1.5] text-stone">
              Each developer sees only their own sites and visitor metrics,
              isolated by row-level security.
            </div>
          )}
        </div>

        {serverError ? (
          <p
            role="alert"
            className="text-[14px] leading-[1.45] text-deep-terracotta"
          >
            {serverError}
          </p>
        ) : null}

        {infoNotice ? (
          <p
            role="status"
            aria-live="polite"
            className="rounded-control bg-cream px-[12px] py-[10px] text-[14px] leading-[1.45] text-ink"
          >
            {infoNotice}
          </p>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          loading={loading}
          disabled={Boolean(oauthProvider) || isCoolingDown}
          className="w-full tabular-nums"
        >
          {isCoolingDown
            ? `Wait ${cooldownSeconds}s`
            : isSignUp
              ? "Create account"
              : "Sign in"}
        </Button>
      </form>

      <div className="flex items-center gap-[12px]" aria-hidden="true">
        <span className="h-[1px] flex-1 bg-sand" />
        <span className="text-[14px] text-stone">or continue with</span>
        <span className="h-[1px] flex-1 bg-sand" />
      </div>

      <div className="grid grid-cols-1 gap-[10px] sm:grid-cols-2">
        <Button
          type="button"
          variant="secondary"
          loading={oauthProvider === "google"}
          disabled={loading || oauthProvider === "github" || isCoolingDown}
          onClick={() => handleOAuthSignIn("google")}
          className="w-full"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.23 1.18-3.25 0-6.01-2.2-6.99-5.15H1.01v3.14C3.05 21.2 7.21 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.01 14.02A7.18 7.18 0 0 1 4.62 12c0-.7.13-1.38.39-2.02V6.84H1.01A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.01 5.16l4-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.83c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.8 1.01 6.84l4 3.14C5.99 7.03 8.75 4.83 12 4.83Z"
            />
          </svg>
          <span>Google</span>
        </Button>

        <Button
          type="button"
          variant="secondary"
          loading={oauthProvider === "github"}
          disabled={loading || oauthProvider === "google" || isCoolingDown}
          onClick={() => handleOAuthSignIn("github")}
          className="w-full"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
          </svg>
          <span>GitHub</span>
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-[6px] border-t border-sand pt-[10px] text-[14px] text-stone">
        <span>
          {isSignUp ? "Already have an account?" : "New to Trace4Light?"}
        </span>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => switchMode(isSignUp ? "signin" : "signup")}
          className="t4l-hover-tint inline-flex min-h-[44px] cursor-pointer items-center rounded-control px-[8px] font-medium text-deep-terracotta underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSignUp ? "Sign in" : "Create account"}
        </button>
      </div>
    </div>
  );

  if (embedded) {
    return (
      <div className="flex flex-col gap-[16px]">
        {formHeader}
        {formBody}
      </div>
    );
  }

  return (
    <Panel
      title={isSignUp ? "Create account" : "Sign in"}
      subtitle={
        <span className="block min-h-[42px]">
          {isSignUp
            ? "Create an account with Google, GitHub, or your email and a password."
            : "Sign in with Google, GitHub, or your email and password."}
        </span>
      }
    >
      {formBody}
    </Panel>
  );
}
