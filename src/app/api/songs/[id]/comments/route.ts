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
  const { body } = await req.json();

  if (!body?.trim()) {
    return NextResponse.json(
      { error: "댓글 내용을 입력해주세요." },
      { status: 400 }
    );
  }

  const db = getDb();

  const song = db.prepare("SELECT id FROM songs WHERE id = ?").get(id);
  if (!song) {
    return NextResponse.json({ error: "곡을 찾을 수 없습니다." }, { status: 404 });
  }

  const result = db
    .prepare(
      "INSERT INTO comments (body, userId, songId) VALUES (?, ?, ?)"
    )
    .run(body.trim(), auth.userId, id);

  const songInfo = db.prepare("SELECT title FROM songs WHERE id = ?").get(id) as { title: string } | undefined;
  logActivity(auth.userId, "comment_create", `${songInfo?.title || `곡#${id}`}: ${body.trim().slice(0, 50)}`, auth.bandId);

  return NextResponse.json({
    comment: {
      id: result.lastInsertRowid,
      body: body.trim(),
      userId: auth.userId,
      userName: auth.name,
      songId: Number(id),
      createdAt: new Date().toISOString(),
    },
  });
}
