import Link from "next/link";
import { redirect } from "next/navigation";
import Logo from "@/components/Logo";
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
    <main className="t4l-page-shell mx-auto flex min-h-dvh w-full max-w-[540px] flex-col justify-between">
      <header className="flex items-center justify-between gap-[16px] border-b border-sand pb-[20px]">
        <Logo href="/" size="md" />
        <Link
          href="/"
          className="t4l-hover-tint inline-flex min-h-[44px] items-center rounded-control px-[12px] text-[14px] font-medium text-deep-terracotta no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-terracotta"
        >
          Back home
        </Link>
      </header>

      <div className="my-[clamp(32px,6vw,48px)] flex flex-col gap-[24px]">
        <div className="flex flex-col gap-[8px]">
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

      <footer className="border-t border-sand pt-[20px] text-[14px] text-stone">
        Trace4Light · Google, GitHub &amp; email sign-in
      </footer>
    </main>
  );
}
