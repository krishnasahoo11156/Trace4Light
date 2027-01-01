import { headers } from "next/headers";
import { Suspense } from "react";
import DataStateNotice from "@/components/dashboard/DataStateNotice";
import SitesClient from "@/components/dashboard/SitesClient";
import { fetchUserSites } from "@/lib/dashboardQueries";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Sites — Trace4Light",
  description:
    "Manage your Vercel sites, connection status, and tracking snippets.",
};

async function getAppOrigin() {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured && configured.trim()) {
    return configured.trim().replace(/\/+$/, "");
  }

  // On Vercel, prefer the public production domain over protected preview/team URLs.
  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProdUrl && vercelProdUrl.trim()) {
    return `https://${vercelProdUrl.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "")}`;
  }

  const headerStore = await headers();
  const host =
    headerStore.get("x-forwarded-host") || headerStore.get("host") || "";
  if (!host) {
    return "";
  }
  const proto =
    headerStore.get("x-forwarded-proto") ||
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");
  return `${proto}://${host}`;
}

export default async function DashboardSitesPage() {
  const supabase = await createClient();
  const [{ sites, error }, appOrigin] = await Promise.all([
    fetchUserSites(supabase),
    getAppOrigin(),
  ]);

  return (
    <Suspense
      fallback={<DataStateNotice state="loading" title="Loading sites" />}
    >
      <SitesClient
        initialSites={sites}
        queryError={error}
        appOrigin={appOrigin}
      />
    </Suspense>
  );
}
