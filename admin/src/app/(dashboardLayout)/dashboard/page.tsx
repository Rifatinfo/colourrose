import { redirect } from "next/navigation";

// This was a placeholder ("ShopManagerDashboard"). Shop managers now use the
// real dashboard, where AccessGuard shows the pages their Role allows.
export default function ShopManagerDashboard() {
  redirect("/admin");
}
