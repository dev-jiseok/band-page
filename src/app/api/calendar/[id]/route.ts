import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/session";
import { logActivity } from "@/lib/log";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const db = getDb();

  const event = db
    .prepare("SELECT userId FROM calendar_events WHERE id = ?")
    .get(id) as { userId: number } | undefined;

  if (!event) {
    return NextResponse.json({ error: "일정을 찾을 수 없습니다." }, { status: 404 });
  }

  if (event.userId !== auth.userId && !auth.isAdmin) {
    return NextResponse.json({ error: "본인의 일정만 삭제할 수 있습니다." }, { status: 403 });
  }

  const eventInfo = db.prepare("SELECT date, title, type FROM calendar_events WHERE id = ?").get(id) as { date: string; title: string; type: string } | undefined;
  db.prepare("DELETE FROM calendar_events WHERE id = ?").run(id);
  logActivity(auth.userId, "calendar_event_delete", eventInfo ? `${eventInfo.date} [${eventInfo.type}] ${eventInfo.title}` : `id:${id}`, auth.bandId);
  return NextResponse.json({ ok: true });
}
