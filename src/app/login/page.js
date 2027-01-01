import Link from "next/link";
import { redirect } from "next/navigation";
import Logo from "@/components/Logo";
import LoginAmbientStage from "@/components/auth/LoginAmbientStage";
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
    <div className="min-h-dvh bg-cream lg:grid lg:grid-cols-2">
      {/* Desktop left ambient split panel with layered sweeping arcs */}
      <aside className="relative hidden overflow-hidden lg:flex lg:min-h-dvh lg:flex-col lg:justify-between lg:border-r lg:border-sand lg:bg-cream lg:px-[clamp(32px,4vw,64px)] lg:py-[clamp(28px,3.5vw,44px)]">
        {/* Sweeping warm concentric background arcs + gentle floating rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <div className="absolute -left-[22%] top-1/2 h-[125%] w-[112%] -translate-y-1/2 rounded-full bg-sand/45" />
          <div className="absolute -left-[26%] top-1/2 h-[94%] w-[90%] -translate-y-1/2 rounded-full bg-[#EFE3CE]" />
          <div className="t4l-auth-float-a absolute top-[12%] right-[12%] h-[42px] w-[42px] rounded-full border-2 border-terracotta/25" />
          <div className="t4l-auth-float-b absolute right-[18%] bottom-[16%] h-[20px] w-[20px] rounded-full bg-terracotta/15" />
          <div className="t4l-auth-float-b absolute bottom-[28%] left-[10%] h-[30px] w-[30px] rounded-full border border-stone/20" />
        </div>

        <header className="relative z-10 flex items-center justify-between">
          <Logo href="/" size="md" />
        </header>

        <div className="relative z-10 my-auto flex flex-col items-center justify-center py-[16px]">
          <LoginAmbientStage />
        </div>

        <div className="relative z-10 flex flex-col gap-[16px]">
          <div className="flex max-w-[440px] flex-col gap-[8px]">
            <h1 className="font-heading text-[clamp(32px,3vw,42px)] font-normal leading-[1.15] text-ink">
              Welcome to Trace4Light
            </h1>
            <p className="text-[16px] leading-[1.6] text-stone">
              Track visits across your own Vercel sites with strict per-account
              isolation.
            </p>
          </div>
          <p className="border-t border-sand pt-[16px] text-[14px] text-stone">
            First-party analytics · No cookies · Per-user isolation
          </p>
        </div>
      </aside>

      {/* Right form workspace (and preserved clean mobile layout below lg) */}
      <main className="t4l-page-shell relative mx-auto flex min-h-dvh w-full max-w-[540px] flex-col justify-between overflow-hidden lg:max-w-none lg:bg-paper/45 lg:px-[clamp(32px,4vw,64px)] lg:py-[clamp(28px,3.5vw,44px)]">
        {/* Subtle floating canvas rings behind the right form side on desktop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 hidden overflow-hidden lg:block"
        >
          <div className="t4l-auth-float-b absolute top-[14%] left-[12%] h-[34px] w-[34px] rounded-full border-2 border-sand" />
          <div className="t4l-auth-float-a absolute right-[10%] bottom-[14%] h-[22px] w-[22px] rounded-full bg-terracotta/12" />
          <div className="t4l-auth-float-a absolute right-[14%] top-[22%] h-[14px] w-[14px] rounded-full bg-sage/18" />
        </div>

        <header className="relative z-10 flex items-center justify-between gap-[16px] border-b border-sand pb-[20px] lg:justify-end lg:border-b-0 lg:pb-0">
          <div className="lg:hidden">
            <Logo href="/" size="md" />
          </div>
          <Link
            href="/"
            className="t4l-hover-tint inline-flex min-h-[44px] items-center rounded-control px-[12px] text-[14px] font-medium text-deep-terracotta no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
          >
            Back home
          </Link>
        </header>

        <div className="relative z-10 my-[clamp(32px,6vw,48px)] mx-auto flex w-full max-w-[440px] flex-col gap-[24px] lg:my-auto">
          <div className="flex flex-col gap-[8px] lg:hidden">
            <h1 className="font-heading text-[clamp(28px,5vw,44px)] font-normal leading-[1.15] text-ink">
              Welcome to Trace4Light
            </h1>
            <p className="text-[16px] leading-[1.6] text-stone">
              Track visits across your own Vercel sites with strict per-account
              isolation.
            </p>
          </div>

          <LoginForm initialError={initialError} nextPath={nextPath} />
        </div>

        <footer className="relative z-10 border-t border-sand pt-[20px] text-[14px] text-stone lg:mx-auto lg:w-full lg:max-w-[440px] lg:border-t-0 lg:pt-0 lg:text-center">
          Trace4Light · Google, GitHub &amp; email sign-in
        </footer>
      </main>
    </div>
  );
}
