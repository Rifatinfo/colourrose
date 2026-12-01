import { redirect } from "next/navigation";

// This was a placeholder ("MediaDashboard"). Media managers now use the real
// dashboard, where AccessGuard shows the pages their Role allows.
export default function MediaDashboardPage() {
  redirect("/admin");
}
