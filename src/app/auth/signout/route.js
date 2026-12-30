import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Signs out the current Supabase user and redirects to /login.
 */
export async function POST(request) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}
