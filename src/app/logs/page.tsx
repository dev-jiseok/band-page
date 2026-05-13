import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import Header from "@/app/components/Header";
import LogViewer from "./LogViewer";

export const dynamic = "force-dynamic";

export default async function LogsPage() {
  const session = await getSession();
  if (!session.userId) redirect("/login");
  if (!session.isAdmin) redirect("/");

  return (
    <div className="min-h-screen bg-gray-50">
      <Header userName={session.name} isAdmin={session.isAdmin || false} isSuperAdmin={session.isSuperAdmin || false} bandName={session.bandName} bandId={session.bandId} />
      <main className="max-w-4xl mx-auto px-4 py-6">
        <h1 className="text-xl font-bold text-gray-900 mb-6">활동 로그</h1>
        <LogViewer />
      </main>
    </div>
  );
}
