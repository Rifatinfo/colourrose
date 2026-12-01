import { AccessGuard } from "@/components/shared/AccessGuard";

export default function DashboardAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="mx-auto container">
      {/* Only pages the signed-in user's Role allows. */}
      <AccessGuard>{children}</AccessGuard>
    </div>
  );
}
