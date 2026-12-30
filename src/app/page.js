import Link from "next/link";
import Logo from "@/components/Logo";
import Panel from "@/components/ui/Panel";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[880px] flex-col justify-between px-[16px] py-[32px] sm:px-[32px] sm:py-[48px]">
      <header className="flex items-center justify-between gap-[16px] border-b border-sand pb-[24px]">
        <Logo href="/" size="md" />
        <Link
          href="/styleguide"
          className="inline-flex min-h-[44px] items-center rounded-control px-[12px] text-[14px] font-medium text-deep-terracotta no-underline transition-colors duration-150 hover:bg-ink/5"
        >
          Styleguide
        </Link>
      </header>

      <div className="my-[48px] flex flex-col gap-[32px]">
        <div className="flex flex-col gap-[16px]">
          <h1 className="font-heading text-[28px] font-normal leading-[1.15] text-ink sm:text-[44px]">
            Quiet, privacy-first analytics for your Vercel projects.
          </h1>
          <p className="max-w-[60ch] text-[16px] leading-[1.6] text-stone">
            Trace4Light follows each visitor&apos;s journey as a calm trail of
            joined stops—no fingerprinting, no raw IP storage, and strict
            per-developer data isolation.
          </p>
        </div>

        <Panel
          title="Foundation setup"
          subtitle="Design tokens, typography, brand assets, and core UI primitives are ready to inspect."
        >
          <div className="flex flex-wrap items-center gap-[12px]">
            <Link
              href="/styleguide"
              className="inline-flex min-h-[44px] items-center justify-center rounded-control bg-terracotta px-[16px] py-[10px] text-[16px] font-medium text-paper no-underline transition-[background-color,transform] duration-150 hover:bg-terracotta-hover hover:text-paper active:scale-[0.98]"
            >
              Open /styleguide
            </Link>
            <span className="text-[14px] text-stone">
              Auth, database, and tracking script are not enabled yet.
            </span>
          </div>
        </Panel>
      </div>

      <footer className="border-t border-sand pt-[24px] text-[14px] text-stone">
        Trace4Light · Warm, quiet, light theme
      </footer>
    </main>
  );
}
