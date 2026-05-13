import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/session";
import { logActivity } from "@/lib/log";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { value } = await req.json();

  if (value !== "O" && value !== "X") {
    return NextResponse.json({ error: "O 또는 X만 가능합니다." }, { status: 400 });
  }

  const db = getDb();

  const song = db.prepare("SELECT id, title FROM songs WHERE id = ?").get(id) as { id: number; title: string } | undefined;
  if (!song) {
    return NextResponse.json({ error: "곡을 찾을 수 없습니다." }, { status: 404 });
  }

  const existing = db
    .prepare("SELECT id, value FROM votes WHERE userId = ? AND songId = ?")
    .get(auth.userId, id) as { id: number; value: string } | undefined;

  if (existing) {
    if (existing.value === value) {
      db.prepare("DELETE FROM votes WHERE id = ?").run(existing.id);
      logActivity(auth.userId, "vote_remove", `${song.title} (${value} 취소)`, auth.bandId);
      return NextResponse.json({ action: "removed" });
    } else {
      db.prepare("UPDATE votes SET value = ? WHERE id = ?").run(
        value,
        existing.id
      );
      logActivity(auth.userId, "vote_change", `${song.title} (${existing.value}→${value})`, auth.bandId);
      return NextResponse.json({ action: "changed", value });
    }
  } else {
    db.prepare(
      "INSERT INTO votes (value, userId, songId) VALUES (?, ?, ?)"
    ).run(value, auth.userId, id);
    logActivity(auth.userId, "vote_create", `${song.title} (${value})`, auth.bandId);
    return NextResponse.json({ action: "created", value });
  }
}
