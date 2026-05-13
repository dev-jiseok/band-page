import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import Header from "@/app/components/Header";
import ScheduleCalendar from "@/app/components/ScheduleCalendar";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const session = await getSession();
  if (!session.userId) redirect("/login");

  return (
    <div className="min-h-screen bg-gray-50">
      <Header userName={session.name} isAdmin={session.isAdmin || false} isSuperAdmin={session.isSuperAdmin || false} bandName={session.bandName} bandId={session.bandId} />
      <main className="max-w-3xl mx-auto px-4 py-6">
        <h1 className="text-xl font-bold text-gray-900 mb-6">합주 날짜 투표</h1>
        <ScheduleCalendar
          currentUserId={session.userId}
          currentUserName={session.name!}
          isAdmin={session.isAdmin || false}
        />
      </main>
    </div>
  );
}
