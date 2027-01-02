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
    <div className="min-h-dvh bg-cream">
      <div className="t4l-page-shell mx-auto flex min-h-dvh w-full max-w-[1080px] flex-col justify-between lg:pt-[28px] lg:pb-[24px]">
        <header className="flex items-center justify-between gap-[16px] border-b border-sand pb-[16px]">
          <Logo href="/" size="md" />
          <Link
            href="/"
            className="t4l-hover-tint inline-flex min-h-[44px] items-center rounded-control px-[12px] text-[14px] font-medium text-deep-terracotta no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
          >
            Back home
          </Link>
        </header>

        <main className="my-auto grid grid-cols-1 items-start gap-[28px] py-[clamp(20px,3vw,32px)] lg:grid-cols-[1.08fr_440px] lg:items-stretch lg:gap-[64px]">
          <section className="flex flex-col justify-between gap-[20px] lg:pt-[8px]">
            <div
              style={{ "--t4l-delay": "60ms" }}
              className="t4l-rise-in flex flex-col gap-[10px]"
            >
              <h1 className="font-heading text-[clamp(28px,4.2vw,42px)] font-normal leading-[1.12] text-ink">
                Welcome to Trace4Light
              </h1>
              <p className="max-w-[44ch] text-[16px] leading-[1.6] text-stone">
                Track visits across your own Vercel sites with strict
                per-account isolation.
              </p>
            </div>

            <div
              style={{ "--t4l-delay": "140ms" }}
              className="t4l-rise-in my-auto hidden pt-[12px] lg:block"
            >
              <LoginAmbientStage />
            </div>
          </section>

          <section
            style={{ "--t4l-delay": "100ms" }}
            className="t4l-rise-in mx-auto w-full max-w-[440px] lg:mx-0"
          >
            <LoginForm initialError={initialError} nextPath={nextPath} />
          </section>
        </main>

        <footer className="border-t border-sand pt-[16px] text-[14px] text-stone">
          Trace4Light · Google, GitHub &amp; email sign-in
        </footer>
      </div>
    </div>
  );
}
