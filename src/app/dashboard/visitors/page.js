import { Suspense } from "react";
import DataStateNotice from "@/components/dashboard/DataStateNotice";
import VisitorsClient from "@/components/dashboard/VisitorsClient";
import { fetchVisitorsData } from "@/lib/dashboardQueries";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Visitors — Trace4Light",
  description: "Searchable visitor list with visit history and page trails.",
};

export default async function DashboardVisitorsPage({ searchParams }) {
  const resolvedParams = await searchParams;
  const rawSiteId =
    typeof resolvedParams?.site === "string" ? resolvedParams.site : "all";

  const supabase = await createClient();
  const { sites, selectedSiteId, visitors, error } = await fetchVisitorsData(
    supabase,
    rawSiteId
  );

  return (
    <Suspense
      fallback={<DataStateNotice state="loading" title="Loading visitors" />}
    >
      <VisitorsClient
        sites={sites}
        selectedSiteId={selectedSiteId}
        visitors={visitors}
        queryError={error}
      />
    </Suspense>
  );
}
