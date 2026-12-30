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

export default async function DashboardSitesPage() {
  const supabase = await createClient();
  const { sites, error } = await fetchUserSites(supabase);

  return (
    <Suspense
      fallback={<DataStateNotice state="loading" title="Loading sites" />}
    >
      <SitesClient initialSites={sites} queryError={error} />
    </Suspense>
  );
}
