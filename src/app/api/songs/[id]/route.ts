import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/session";
import { logActivity } from "@/lib/log";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const db = getDb();

  const song = db
    .prepare(
      `SELECT
        s.id, s.title, s.artist, s.session, s.difficulty,
        s.youtubeUrl, s.memo, s.authorId, s.createdAt, s.picked,
        u.name as authorName,
        (SELECT COUNT(*) FROM votes WHERE songId = s.id AND value = 'O') as oCount,
        (SELECT COUNT(*) FROM votes WHERE songId = s.id AND value = 'X') as xCount,
        (SELECT COUNT(*) FROM comments WHERE songId = s.id) as commentCount,
        (SELECT value FROM votes WHERE songId = s.id AND userId = ?) as myVote
      FROM songs s
      JOIN users u ON s.authorId = u.id
      WHERE s.id = ?`
    )
    .get(auth.userId, id);

  if (!song) {
    return NextResponse.json({ error: "곡을 찾을 수 없습니다." }, { status: 404 });
  }

  const votes = db
    .prepare(
      `SELECT v.id, v.value, v.userId, u.name as userName, v.songId
       FROM votes v JOIN users u ON v.userId = u.id
       WHERE v.songId = ?`
    )
    .all(id);

  const comments = db
    .prepare(
      `SELECT c.id, c.body, c.userId, u.name as userName, c.songId, c.createdAt
       FROM comments c JOIN users u ON c.userId = u.id
       WHERE c.songId = ?
       ORDER BY c.createdAt ASC`
    )
    .all(id);

  return NextResponse.json({ song, votes, comments });
}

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

  const song = db
    .prepare("SELECT authorId FROM songs WHERE id = ?")
    .get(id) as { authorId: number } | undefined;

  if (!song) {
    return NextResponse.json({ error: "곡을 찾을 수 없습니다." }, { status: 404 });
  }

  if (song.authorId !== auth.userId && !auth.isAdmin) {
    return NextResponse.json(
      { error: "본인이 제안한 곡만 삭제할 수 있습니다." },
      { status: 403 }
    );
  }

  const songInfo = db.prepare("SELECT title, artist FROM songs WHERE id = ?").get(id) as { title: string; artist: string } | undefined;
  db.prepare("DELETE FROM songs WHERE id = ?").run(id);
  logActivity(auth.userId, "song_delete", songInfo ? `${songInfo.title} - ${songInfo.artist}` : `id:${id}`, auth.bandId);
  return NextResponse.json({ ok: true });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!auth.isAdmin) {
    return NextResponse.json({ error: "관리자만 곡을 이동할 수 있습니다." }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();

  const db = getDb();
  const song = db.prepare("SELECT title, artist, roundId, picked FROM songs WHERE id = ?").get(id) as { title: string; artist: string; roundId: number | null; picked: number } | undefined;
  if (!song) {
    return NextResponse.json({ error: "곡을 찾을 수 없습니다." }, { status: 404 });
  }

  if ("picked" in body) {
    const newPicked = body.picked ? 1 : 0;
    db.prepare("UPDATE songs SET picked = ? WHERE id = ?").run(newPicked, id);
    logActivity(auth.userId, "song_pick", `${song.title} - ${song.artist} (${newPicked ? "확정" : "확정 해제"})`, auth.bandId);
    return NextResponse.json({ ok: true });
  }

  const { roundId } = body;
  if (roundId !== null && roundId !== undefined) {
    const round = db.prepare("SELECT id, name FROM rounds WHERE id = ?").get(roundId);
    if (!round) {
      return NextResponse.json({ error: "라운드를 찾을 수 없습니다." }, { status: 404 });
    }
  }

  db.prepare("UPDATE songs SET roundId = ? WHERE id = ?").run(roundId ?? null, id);

  const roundName = roundId
    ? (db.prepare("SELECT name FROM rounds WHERE id = ?").get(roundId) as { name: string })?.name
    : "미분류";
  logActivity(auth.userId, "song_move", `${song.title} - ${song.artist} → ${roundName}`, auth.bandId);

  return NextResponse.json({ ok: true });
}
