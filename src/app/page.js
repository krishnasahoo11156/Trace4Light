import Link from "next/link";
import GeminiLogoAnimation from "@/components/GeminiLogoAnimation";
import Logo from "@/components/Logo";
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
    <div className="relative min-h-dvh overflow-x-clip">
      <div aria-hidden="true" className="t4l-hero-bg t4l-backdrop-fade">
        <div className="t4l-hero-bg-art" />
      </div>

      <main className="t4l-page-shell relative z-10 mx-auto flex min-h-dvh w-full max-w-[960px] flex-col justify-between">
        <header className="flex flex-wrap items-center justify-between gap-[16px] border-b border-sand pb-[24px]">
          <Logo href="/" size="md" />
          <Link
            href={ctaHref}
            className="t4l-btn t4l-btn-secondary inline-flex min-h-[44px] items-center rounded-control px-[16px] text-[14px] font-medium no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
          >
            {ctaLabel}
          </Link>
        </header>

        <section className="my-[clamp(32px,6vw,64px)] grid grid-cols-1 items-center gap-[32px] md:grid-cols-[1.1fr_0.9fr] md:gap-[48px]">
          <div className="flex flex-col items-start gap-[16px]">
            <h1
              style={{ "--t4l-delay": "80ms" }}
              className="t4l-rise-in font-heading text-[clamp(28px,5vw,44px)] font-normal leading-[1.15] text-ink"
            >
              Quiet, privacy-first analytics for your Vercel projects.
            </h1>
            <p
              style={{ "--t4l-delay": "180ms" }}
              className="t4l-rise-in max-w-[54ch] text-[16px] leading-[1.6] text-stone"
            >
              Trace4Light follows each visitor&apos;s journey as a calm trail of
              joined stops—no fingerprinting, no raw IP storage, and strict
              per-developer data isolation.
            </p>
            <div style={{ "--t4l-delay": "260ms" }} className="t4l-rise-in pt-[8px]">
              <Link
                href={ctaHref}
                className="t4l-btn t4l-btn-primary inline-flex min-h-[44px] items-center justify-center rounded-control px-[22px] py-[10px] text-[16px] font-medium no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
              >
                {ctaLabel}
              </Link>
            </div>
          </div>

          {/* Gallery stage giving generous space to the repeating logo animation */}
          <div
            style={{ "--t4l-delay": "220ms" }}
            className="t4l-rise-in mx-auto flex w-full max-w-[300px] items-center justify-center sm:max-w-[340px] md:max-w-[380px]"
          >
            <div className="flex aspect-square w-full items-center justify-center">
              <GeminiLogoAnimation className="h-[240px] w-[240px] sm:h-[290px] sm:w-[290px] md:h-[340px] md:w-[340px]" />
            </div>
          </div>
        </section>

        <footer className="border-t border-sand pt-[24px] text-[14px] text-stone">
          Trace4Light · Privacy-first analytics for Vercel projects
        </footer>
      </main>
    </div>
  );
}
