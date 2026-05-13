import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/session";
import { logActivity } from "@/lib/log";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rounds = db
    .prepare(
      `SELECT r.*, u.name as createdByName,
        (SELECT COUNT(*) FROM songs WHERE roundId = r.id) as songCount
       FROM rounds r
       JOIN users u ON r.createdBy = u.id
       WHERE r.bandId = ?
       ORDER BY r.startDate DESC`
    )
    .all(auth.bandId);

  return NextResponse.json({ rounds });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!auth.isAdmin) {
    return NextResponse.json({ error: "관리자만 라운드를 생성할 수 있습니다." }, { status: 403 });
  }

  const { name, startDate, endDate } = await req.json();

  if (!name?.trim() || !startDate || !endDate) {
    return NextResponse.json({ error: "이름, 시작일, 종료일을 입력해주세요." }, { status: 400 });
  }

  if (startDate > endDate) {
    return NextResponse.json({ error: "종료일이 시작일보다 빠릅니다." }, { status: 400 });
  }

  const db = getDb();
  const result = db
    .prepare("INSERT INTO rounds (name, startDate, endDate, createdBy, bandId) VALUES (?, ?, ?, ?, ?)")
    .run(name.trim(), startDate, endDate, auth.userId, auth.bandId);

  logActivity(auth.userId, "round_create", `${name.trim()} (${startDate} ~ ${endDate})`, auth.bandId);

  return NextResponse.json({
    round: {
      id: result.lastInsertRowid,
      name: name.trim(),
      startDate,
      endDate,
      createdBy: auth.userId,
    },
  });
}
