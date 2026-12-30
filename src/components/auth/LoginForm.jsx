"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Panel from "@/components/ui/Panel";
import { createClient } from "@/lib/supabase/client";

const COOLDOWN_SECONDS = 60;
const MIN_PASSWORD_LENGTH = 8;

const MODES = [
  { key: "signin", label: "Sign in" },
  { key: "signup", label: "Create account" },
];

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
    return "GitHub sign-in was cancelled. You can try again below.";
  }
  if (initialError === "oauth_failed") {
    return "Could not complete GitHub sign-in. Please try again.";
  }
  return "";
}

/**
 * Email + password and GitHub OAuth Sign in / Create account form using Supabase Auth.
 */
export default function LoginForm({ initialError = "", nextPath = "/dashboard" }) {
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
  const [oauthLoading, setOauthLoading] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const inFlightRef = useRef(false);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const isCoolingDown = cooldownSeconds > 0;
  const isBusy = loading || oauthLoading;
  const isSignUp = mode === "signup";
  const modeIndex = isSignUp ? 1 : 0;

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

  async function handleGitHubSignIn() {
    if (inFlightRef.current || isBusy || isCoolingDown) {
      return;
    }

    setServerError("");
    setInfoNotice("");
    inFlightRef.current = true;
    setOauthLoading(true);

    try {
      const supabase = createClient();
      const safeNext = sanitizeNextPath(nextPath);
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "github",
        options: {
          redirectTo,
        },
      });

      if (error) {
        inFlightRef.current = false;
        setOauthLoading(false);

        if (isRateLimitError(error)) {
          setServerError("Too many attempts. Please wait and try again.");
          setCooldownSeconds(COOLDOWN_SECONDS);
        } else if (isNetworkOrServerError(error)) {
          setServerError(
            "Couldn't connect. Check your internet and try again."
          );
        } else {
          setServerError("Could not start GitHub sign-in. Please try again.");
        }
      }
    } catch {
      inFlightRef.current = false;
      setOauthLoading(false);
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

  return (
    <Panel
      title={isSignUp ? "Create account" : "Sign in"}
      subtitle={
        isSignUp
          ? "Create an account with GitHub or your email and a password."
          : "Sign in with GitHub or your email and password."
      }
    >
      <div className="flex flex-col gap-[20px]">
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="relative grid grid-cols-2 rounded-control bg-cream p-[4px]"
        >
          <span
            aria-hidden="true"
            className="t4l-pill-slider pointer-events-none absolute top-[4px] bottom-[4px] left-[4px] w-[calc((100%-8px)/2)] rounded-control bg-paper"
            style={{ transform: `translateX(${modeIndex * 100}%)` }}
          />
          {MODES.map((item) => {
            const active = mode === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={isBusy}
                onClick={() => switchMode(item.key)}
                className={`relative z-10 min-h-[44px] cursor-pointer rounded-control px-[12px] text-center text-[14px] font-medium transition-colors duration-[180ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta disabled:cursor-not-allowed ${
                  active ? "text-ink" : "text-stone hover:text-ink"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="secondary"
          loading={oauthLoading}
          disabled={loading || isCoolingDown}
          onClick={handleGitHubSignIn}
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
          <span>Continue with GitHub</span>
        </Button>

        <div className="flex items-center gap-[12px]" aria-hidden="true">
          <span className="h-[1px] flex-1 bg-sand" />
          <span className="text-[14px] text-stone">or</span>
          <span className="h-[1px] flex-1 bg-sand" />
        </div>

        <form
          method="post"
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-[20px]"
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
            hint={
              isSignUp && !passwordError
                ? `Minimum ${MIN_PASSWORD_LENGTH} characters.`
                : undefined
            }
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

          {isSignUp ? (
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
          ) : null}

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

          <div className="flex flex-wrap items-center justify-end gap-[12px]">
            <Button
              type="submit"
              variant="primary"
              loading={loading}
              disabled={oauthLoading || isCoolingDown}
              className="w-full min-w-[164px] tabular-nums sm:w-auto"
            >
              {isCoolingDown
                ? `Wait ${cooldownSeconds}s`
                : isSignUp
                  ? "Create account"
                  : "Sign in"}
            </Button>
          </div>
        </form>
      </div>
    </Panel>
  );
}
