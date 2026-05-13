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
  if (!auth.isAdmin) {
    return NextResponse.json({ error: "관리자만 삭제할 수 있습니다." }, { status: 403 });
  }

  const { id } = await params;
  const db = getDb();

  const round = db.prepare("SELECT name FROM rounds WHERE id = ?").get(id) as { name: string } | undefined;
  if (!round) {
    return NextResponse.json({ error: "라운드를 찾을 수 없습니다." }, { status: 404 });
  }

  db.prepare("UPDATE songs SET roundId = NULL WHERE roundId = ?").run(id);
  db.prepare("DELETE FROM rounds WHERE id = ?").run(id);
  logActivity(auth.userId, "round_delete", round.name, auth.bandId);

  return NextResponse.json({ ok: true });
}
