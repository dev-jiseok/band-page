import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import Header from "@/app/components/Header";
import AdminDashboard from "./AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();
  if (!session.userId) redirect("/login");
  if (!session.isSuperAdmin) redirect("/");

  return (
    <div className="min-h-screen bg-gray-50">
      <Header
        userName={session.name}
        isAdmin={session.isAdmin || false}
        isSuperAdmin={session.isSuperAdmin || false}
        bandName={session.bandName}
        bandId={session.bandId}
      />
      <main className="max-w-4xl mx-auto px-4 py-6">
        <h1 className="text-xl font-bold text-gray-900 mb-6">관리자 대시보드</h1>
        <AdminDashboard />
      </main>
    </div>
  );
}
