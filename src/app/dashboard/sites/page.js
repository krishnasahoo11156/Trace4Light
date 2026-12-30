import { Suspense } from "react";
import DataStateNotice from "@/components/dashboard/DataStateNotice";
import SitesClient from "@/components/dashboard/SitesClient";

export const metadata = {
  title: "Sites — Trace4Light",
  description:
    "Sample Vercel projects, connection status, and tracking snippet preview.",
};

export default function DashboardSitesPage() {
  return (
    <Suspense
      fallback={<DataStateNotice state="loading" title="Loading sites" />}
    >
      <SitesClient />
    </Suspense>
  );
}
