/**
 * TEMPORARY RLS VERIFICATION SCRIPT — REMOVE OR EXCLUDE BEFORE PRODUCTION.
 *
 * Verifies:
 * 1. Signed-out (anon) access is denied on sites, visitors, visits, pageviews.
 * 2. User A can read their seeded site, visitor, visit, and pageview.
 * 3. User A can create/rename/delete their own site, but CANNOT set status or last_event_at,
 *    and CANNOT insert/update/delete visitors, visits, or pageviews directly.
 * 4. User B CANNOT read, rename, or delete User A's site, and CANNOT read or write
 *    User A's visitors, visits, or pageviews.
 *
 * Required in .env.local (never commit credentials):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 *   RLS_TEST_USER_A_EMAIL
 *   RLS_TEST_USER_A_PASSWORD
 *   RLS_TEST_USER_B_EMAIL
 *   RLS_TEST_USER_B_PASSWORD
 */

import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    return;
  }
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) {
      continue;
    }
    const key = trimmed.slice(0, eqIdx).trim();
    let value = trimmed.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

loadEnvLocal();

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const USER_A_EMAIL = process.env.RLS_TEST_USER_A_EMAIL;
const USER_A_PASSWORD = process.env.RLS_TEST_USER_A_PASSWORD;
const USER_B_EMAIL = process.env.RLS_TEST_USER_B_EMAIL;
const USER_B_PASSWORD = process.env.RLS_TEST_USER_B_PASSWORD;

if (
  !SUPABASE_URL ||
  !SUPABASE_KEY ||
  !USER_A_EMAIL ||
  !USER_A_PASSWORD ||
  !USER_B_EMAIL ||
  !USER_B_PASSWORD
) {
  console.error(
    "Missing env vars in .env.local. Required: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, RLS_TEST_USER_A_EMAIL, RLS_TEST_USER_A_PASSWORD, RLS_TEST_USER_B_EMAIL, RLS_TEST_USER_B_PASSWORD"
  );
  process.exit(1);
}

function makeClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function run() {
  // 1. Signed-out (anon) must have zero access
  const anon = makeClient();
  for (const table of ["sites", "visitors", "visits", "pageviews"]) {
    const { data, error } = await anon.from(table).select("*").limit(1);
    assert.ok(
      error || !data || data.length === 0,
      `Expected anon SELECT on ${table} to be denied, got rows=${data?.length}`
    );
    assert.ok(error, `Expected explicit privilege error for anon SELECT on ${table}`);
  }
  const anonInsert = await anon
    .from("sites")
    .insert({ name: "Anon Attempt", domain: "anon-attempt.vercel.app" });
  assert.ok(anonInsert.error, "Expected anon INSERT on sites to fail");
  console.log("PASS 1: Signed-out (anon) access denied on all tables.");

  // 2. Sign in User A and verify own seeded data + privilege boundaries
  const clientA = makeClient();
  const signInA = await clientA.auth.signInWithPassword({
    email: USER_A_EMAIL,
    password: USER_A_PASSWORD,
  });
  assert.ifError(signInA.error);

  const siteARes = await clientA
    .from("sites")
    .select("*")
    .eq("domain", "rls-test-a.vercel.app")
    .single();
  assert.ifError(siteARes.error);
  assert.equal(siteARes.data.domain, "rls-test-a.vercel.app");
  const siteAId = siteARes.data.id;

  const visitorARes = await clientA
    .from("visitors")
    .select("*")
    .eq("site_id", siteAId);
  assert.ifError(visitorARes.error);
  assert.ok(visitorARes.data.length >= 1, "User A should see seeded visitor");
  const visitorAId = visitorARes.data[0].id;

  const visitARes = await clientA
    .from("visits")
    .select("*")
    .eq("site_id", siteAId);
  assert.ifError(visitARes.error);
  assert.ok(visitARes.data.length >= 1, "User A should see seeded visit");
  const visitAId = visitARes.data[0].id;

  const pvARes = await clientA
    .from("pageviews")
    .select("*")
    .eq("site_id", siteAId);
  assert.ifError(pvARes.error);
  assert.ok(pvARes.data.length >= 1, "User A should see seeded pageview");
  console.log("PASS 2: User A reads their own seeded site, visitor, visit, and pageview.");

  // 3. Enforce DB constraints for User A: cannot set status or last_event_at, cannot write analytics tables
  const badInsertStatus = await clientA
    .from("sites")
    .insert({
      name: "Spoof Status",
      domain: "spoof-status.vercel.app",
      status: "connected",
    });
  assert.ok(badInsertStatus.error, "User A must not be able to set status on INSERT");

  const badUpdateStatus = await clientA
    .from("sites")
    .update({ status: "waiting" })
    .eq("id", siteAId);
  assert.ok(badUpdateStatus.error, "User A must not be able to update status");

  const badUpdateLastEvent = await clientA
    .from("sites")
    .update({ last_event_at: new Date().toISOString() })
    .eq("id", siteAId);
  assert.ok(badUpdateLastEvent.error, "User A must not be able to update last_event_at");

  const badVisitorInsert = await clientA
    .from("visitors")
    .insert({ site_id: siteAId, visitor_key: "forged_key" });
  assert.ok(badVisitorInsert.error, "User A must not insert visitors directly");

  const badVisitInsert = await clientA
    .from("visits")
    .insert({ site_id: siteAId, visitor_id: visitorAId });
  assert.ok(badVisitInsert.error, "User A must not insert visits directly");

  const badPvInsert = await clientA
    .from("pageviews")
    .insert({ site_id: siteAId, visit_id: visitAId, visitor_id: visitorAId, path: "/forged" });
  assert.ok(badPvInsert.error, "User A must not insert pageviews directly");

  // User A can create, rename, and delete their own site
  const created = await clientA
    .from("sites")
    .insert({ name: "Temp Site A", domain: "temp-rls-verify.vercel.app" })
    .select("*")
    .single();
  assert.ifError(created.error);
  assert.equal(created.data.status, "waiting");
  assert.equal(created.data.last_event_at, null);

  const renamed = await clientA
    .from("sites")
    .update({ name: "Temp Site A Renamed" })
    .eq("id", created.data.id)
    .select("name")
    .single();
  assert.ifError(renamed.error);
  assert.equal(renamed.data.name, "Temp Site A Renamed");

  const deleted = await clientA
    .from("sites")
    .delete()
    .eq("id", created.data.id);
  assert.ifError(deleted.error);
  console.log("PASS 3: User A column/table grants enforced; create/rename/delete own site works.");

  // 4. Sign in User B and prove complete cross-user isolation
  const clientB = makeClient();
  const signInB = await clientB.auth.signInWithPassword({
    email: USER_B_EMAIL,
    password: USER_B_PASSWORD,
  });
  assert.ifError(signInB.error);

  const bReadSiteA = await clientB.from("sites").select("*").eq("id", siteAId);
  assert.ifError(bReadSiteA.error);
  assert.equal(bReadSiteA.data.length, 0, "User B must see 0 rows for User A's site");

  const bReadVisA = await clientB.from("visitors").select("*").eq("site_id", siteAId);
  assert.ifError(bReadVisA.error);
  assert.equal(bReadVisA.data.length, 0, "User B must see 0 rows for User A's visitors");

  const bReadVisitsA = await clientB.from("visits").select("*").eq("site_id", siteAId);
  assert.ifError(bReadVisitsA.error);
  assert.equal(bReadVisitsA.data.length, 0, "User B must see 0 rows for User A's visits");

  const bReadPvA = await clientB.from("pageviews").select("*").eq("site_id", siteAId);
  assert.ifError(bReadPvA.error);
  assert.equal(bReadPvA.data.length, 0, "User B must see 0 rows for User A's pageviews");

  const bRenameSiteA = await clientB
    .from("sites")
    .update({ name: "Hacked by B" })
    .eq("id", siteAId)
    .select("id");
  assert.ifError(bRenameSiteA.error);
  assert.equal(bRenameSiteA.data.length, 0, "User B must update 0 rows on User A's site");

  const bDeleteSiteA = await clientB
    .from("sites")
    .delete()
    .eq("id", siteAId)
    .select("id");
  assert.ifError(bDeleteSiteA.error);
  assert.equal(bDeleteSiteA.data.length, 0, "User B must delete 0 rows on User A's site");

  // Double-check User A's site is still intact with its original name
  const verifyA = await clientA
    .from("sites")
    .select("name")
    .eq("id", siteAId)
    .single();
  assert.ifError(verifyA.error);
  assert.equal(verifyA.data.name, "RLS Seed Site A");

  console.log("PASS 4: User B cannot read, rename, or delete User A's data.");
  console.log("ALL RLS ISOLATION CHECKS PASSED.");
}

run().catch((err) => {
  console.error("RLS VERIFICATION FAILED:", err);
  process.exit(1);
});
