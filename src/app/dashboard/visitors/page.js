import { Suspense } from "react";
import DataStateNotice from "@/components/dashboard/DataStateNotice";
import VisitorsClient from "@/components/dashboard/VisitorsClient";

export const metadata = {
  title: "Visitors — Trace4Light",
  description:
    "Searchable sample visitor list with visit history and page trails.",
};

export default function DashboardVisitorsPage() {
  return (
    <Suspense
      fallback={<DataStateNotice state="loading" title="Loading visitors" />}
    >
      <VisitorsClient />
    </Suspense>
  );
}
