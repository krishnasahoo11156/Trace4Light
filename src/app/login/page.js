import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Sign in — Trace4Light",
  description:
    "Sign in or create a Trace4Light account with Google, GitHub, or email and password.",
};

export default async function LoginPage({ searchParams }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  const resolvedParams = await searchParams;
  const initialError =
    typeof resolvedParams?.error === "string" ? resolvedParams.error : "";
  const nextPath =
    typeof resolvedParams?.next === "string" ? resolvedParams.next : "/dashboard";

  return (
    <div className="flex min-h-dvh items-center justify-center bg-cream px-[16px] py-[clamp(20px,4vw,40px)] sm:px-[24px]">
      <main
        style={{ "--t4l-delay": "60ms" }}
        className="t4l-rise-in grid w-full max-w-[960px] grid-cols-1 overflow-hidden rounded-panel border border-sand bg-paper lg:grid-cols-[0.88fr_1.12fr]"
      >
        {/* Terracotta brand pane (top banner on phones, full-height left pane on desktop) */}
        <section className="relative flex flex-col justify-between gap-[24px] overflow-hidden bg-terracotta p-[24px] text-paper sm:p-[32px] lg:p-[44px]">
          {/* Quiet concentric architectural linework behind the Terracotta pane */}
          <svg
            aria-hidden="true"
            viewBox="0 0 420 560"
            fill="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
            preserveAspectRatio="xMidYMid slice"
          >
            <circle cx="340" cy="490" r="240" stroke="#FFFCF6" strokeWidth="1" />
            <circle
              cx="340"
              cy="490"
              r="175"
              stroke="#FFFCF6"
              strokeWidth="1"
              strokeDasharray="4 7"
            />
            <circle cx="340" cy="490" r="110" stroke="#FFFCF6" strokeWidth="1" />
            <path
              d="M -20 430 C 90 415, 160 330, 265 305 C 335 288, 390 235, 445 180"
              stroke="#FFFCF6"
              strokeWidth="1.2"
            />
            <circle cx="265" cy="305" r="5" fill="#FFFCF6" />
          </svg>

          <header className="relative z-10 flex items-center justify-between gap-[16px]">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-[10px] rounded-control text-paper no-underline hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
              aria-label="Trace4Light home"
            >
              <Image
                src="/brand/trace4light-tile-cream.svg"
                alt=""
                width={28}
                height={28}
                unoptimized
                priority
                className="shrink-0"
              />
              <span className="font-heading text-[24px] font-medium leading-none tracking-[-0.015em] text-paper">
                Trace4Light
              </span>
            </Link>

            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-control px-[12px] text-[14px] font-medium text-paper/90 no-underline transition-colors duration-[180ms] ease-out hover:bg-paper/10 hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper lg:hidden"
            >
              Back home
            </Link>
          </header>

          <div className="relative z-10 flex flex-col items-start gap-[16px] lg:my-auto">
            <h1 className="font-heading text-[clamp(28px,3.2vw,38px)] font-normal leading-[1.14] text-paper">
              Welcome to Trace4Light
            </h1>
            <p className="max-w-[34ch] text-[16px] leading-[1.6] text-paper/90">
              Quiet, privacy-first analytics for your Vercel sites with strict
              per-account isolation.
            </p>
            <div className="hidden pt-[8px] lg:block">
              <Link
                href="/"
                className="t4l-btn inline-flex min-h-[44px] items-center gap-[8px] rounded-control bg-paper px-[18px] py-[10px] text-[14px] font-medium text-ink no-underline hover:bg-cream hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
              >
                <span aria-hidden="true">&larr;</span>
                <span>Back home</span>
              </Link>
            </div>
          </div>

          <footer className="relative z-10 hidden border-t border-paper/20 pt-[16px] text-[14px] text-paper/85 lg:block">
            Trace4Light · First-party analytics
          </footer>
        </section>

        {/* Paper form pane */}
        <section className="flex flex-col justify-center bg-paper p-[20px] sm:p-[32px] lg:p-[44px]">
          <LoginForm initialError={initialError} nextPath={nextPath} embedded />
        </section>
      </main>
    </div>
  );
}
