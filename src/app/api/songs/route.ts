import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/session";
import { logActivity } from "@/lib/log";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const roundId = searchParams.get("roundId");

  const db = getDb();

  let whereClause = "WHERE s.bandId = ?";
  const params: (number | string)[] = [auth.userId, auth.bandId];

  if (roundId) {
    whereClause += " AND s.roundId = ?";
    params.push(Number(roundId));
  }

  const songs = db
    .prepare(
      `SELECT
        s.id, s.title, s.artist, s.session, s.difficulty,
        s.youtubeUrl, s.memo, s.authorId, s.createdAt, s.roundId, s.picked,
        u.name as authorName,
        (SELECT COUNT(*) FROM votes WHERE songId = s.id AND value = 'O') as oCount,
        (SELECT COUNT(*) FROM votes WHERE songId = s.id AND value = 'X') as xCount,
        (SELECT COUNT(*) FROM comments WHERE songId = s.id) as commentCount,
        (SELECT value FROM votes WHERE songId = s.id AND userId = ?) as myVote
      FROM songs s
      JOIN users u ON s.authorId = u.id
      ${whereClause}
      ORDER BY s.createdAt DESC`
    )
    .all(...params);

  return NextResponse.json({ songs });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { title, artist, session, difficulty, youtubeUrl, memo, roundId } =
    await req.json();

  if (!title?.trim() || !artist?.trim()) {
    return NextResponse.json(
      { error: "곡명과 아티스트를 입력해주세요." },
      { status: 400 }
    );
  }

  if (!session) {
    return NextResponse.json(
      { error: "세션을 선택해주세요." },
      { status: 400 }
    );
  }

  const diff = Number(difficulty);
  if (!diff || diff < 1 || diff > 5) {
    return NextResponse.json(
      { error: "난이도는 1~5 사이로 선택해주세요." },
      { status: 400 }
    );
  }

  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO songs (title, artist, session, difficulty, youtubeUrl, memo, authorId, roundId, bandId)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      title.trim(),
      artist.trim(),
      session,
      diff,
      youtubeUrl?.trim() || null,
      memo?.trim() || null,
      auth.userId,
      roundId || null,
      auth.bandId
    );

  logActivity(auth.userId, "song_create", `${title.trim()} - ${artist.trim()}`, auth.bandId);

  return NextResponse.json({ id: result.lastInsertRowid });
}
