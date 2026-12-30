import { Suspense } from "react";
import DataStateNotice from "@/components/dashboard/DataStateNotice";
import OverviewClient from "@/components/dashboard/OverviewClient";
import { fetchOverviewData } from "@/lib/dashboardQueries";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Overview — Trace4Light",
  description:
    "Live visitors, visits today, active time, and traffic across your sites.",
};

export default async function DashboardOverviewPage({ searchParams }) {
  const resolvedParams = await searchParams;
  const rawSiteId =
    typeof resolvedParams?.site === "string" ? resolvedParams.site : "all";

  const supabase = await createClient();
  const { sites, overview, error } = await fetchOverviewData(
    supabase,
    rawSiteId
  );

  return (
    <Suspense
      fallback={<DataStateNotice state="loading" title="Loading overview" />}
    >
      <OverviewClient
        sites={sites}
        overview={overview}
        queryError={error}
      />
    </Suspense>
  );
}
