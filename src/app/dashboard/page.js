import { Suspense } from "react";
import DataStateNotice from "@/components/dashboard/DataStateNotice";
import OverviewClient from "@/components/dashboard/OverviewClient";

export const metadata = {
  title: "Overview — Trace4Light",
  description:
    "Sample analytics overview with live visitors, visits today, active time, and traffic chart.",
};

export default function DashboardOverviewPage() {
  return (
    <Suspense fallback={<DataStateNotice state="loading" title="Loading overview" />}>
      <OverviewClient />
    </Suspense>
  );
}
