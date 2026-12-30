import Link from "next/link";
import Logo from "@/components/Logo";
import Panel from "@/components/ui/Panel";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let isSignedIn = false;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    isSignedIn = Boolean(user);
  } catch {
    isSignedIn = false;
  }

  const ctaHref = isSignedIn ? "/dashboard" : "/login";
  const ctaLabel = isSignedIn ? "Go to dashboard" : "Sign in";

  return (
    <main className="t4l-page-shell mx-auto flex min-h-dvh w-full max-w-[880px] flex-col justify-between">
      <header className="flex flex-wrap items-center justify-between gap-[16px] border-b border-sand pb-[24px]">
        <Logo href="/" size="md" />
        <Link
          href={ctaHref}
          className="t4l-btn t4l-btn-primary inline-flex min-h-[44px] items-center rounded-control px-[16px] text-[14px] font-medium no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
        >
          {ctaLabel}
        </Link>
      </header>

      <div className="my-[clamp(32px,6vw,48px)] flex flex-col gap-[32px]">
        <div className="flex flex-col gap-[16px]">
          <h1 className="font-heading text-[clamp(28px,5vw,44px)] font-normal leading-[1.15] text-ink">
            Quiet, privacy-first analytics for your Vercel projects.
          </h1>
          <p className="max-w-[60ch] text-[16px] leading-[1.6] text-stone">
            Trace4Light follows each visitor&apos;s journey as a calm trail of
            joined stops—no fingerprinting, no raw IP storage, and strict
            per-developer data isolation.
          </p>
        </div>

        <Panel
          title={isSignedIn ? "Welcome back" : "Get started"}
          subtitle={
            isSignedIn
              ? "You are signed in and ready to inspect your sites and visitor trails."
              : "Sign in with your email and password to add your Vercel sites and view your dashboard."
          }
        >
          <div className="flex flex-wrap items-center gap-[12px]">
            <Link
              href={ctaHref}
              className="t4l-btn t4l-btn-primary inline-flex min-h-[44px] items-center justify-center rounded-control px-[16px] py-[10px] text-[16px] font-medium no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
            >
              {ctaLabel}
            </Link>
          </div>
        </Panel>
      </div>

      <footer className="border-t border-sand pt-[24px] text-[14px] text-stone">
        Trace4Light · Warm, quiet, light theme
      </footer>
    </main>
  );
}
