import Link from "next/link";
import Logo from "@/components/Logo";
import Panel from "@/components/ui/Panel";

export default function HomePage() {
  return (
    <main className="t4l-page-shell mx-auto flex min-h-dvh w-full max-w-[880px] flex-col justify-between">
      <header className="flex flex-wrap items-center justify-between gap-[16px] border-b border-sand pb-[24px]">
        <Logo href="/" size="md" />
        <div className="flex items-center gap-[8px]">
          <Link
            href="/styleguide"
            className="t4l-hover-tint inline-flex min-h-[44px] items-center rounded-control px-[12px] text-[14px] font-medium text-deep-terracotta no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
          >
            Styleguide
          </Link>
          <Link
            href="/login"
            className="t4l-btn t4l-btn-secondary inline-flex min-h-[44px] items-center rounded-control px-[14px] text-[14px] font-medium no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
          >
            Sign in
          </Link>
        </div>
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
          title="Get started"
          subtitle="Sign in with an email magic link to add your Vercel sites and view your dashboard."
        >
          <div className="flex flex-wrap items-center gap-[12px]">
            <Link
              href="/login"
              className="t4l-btn t4l-btn-primary inline-flex min-h-[44px] items-center justify-center rounded-control px-[16px] py-[10px] text-[16px] font-medium no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
            >
              Sign in with magic link
            </Link>
            <Link
              href="/dashboard"
              className="t4l-btn t4l-btn-secondary inline-flex min-h-[44px] items-center justify-center rounded-control px-[16px] py-[10px] text-[16px] font-medium no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
            >
              Open dashboard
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
