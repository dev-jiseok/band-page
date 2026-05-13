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
  const year = searchParams.get("year");
  const month = searchParams.get("month");

  if (!year || !month) {
    return NextResponse.json({ error: "year, month 필수" }, { status: 400 });
  }

  const startDate = `${year}-${month.padStart(2, "0")}-01`;
  const endDate = `${year}-${month.padStart(2, "0")}-31`;

  const db = getDb();
  const events = db
    .prepare(
      `SELECT ce.id, ce.date, ce.title, ce.type, ce.userId, u.name as userName
       FROM calendar_events ce
       JOIN users u ON ce.userId = u.id
       WHERE ce.date >= ? AND ce.date <= ? AND ce.bandId = ?
       ORDER BY ce.createdAt ASC`
    )
    .all(startDate, endDate, auth.bandId);

  return NextResponse.json({ events });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { date, title, type } = await req.json();

  if (!date || !title?.trim()) {
    return NextResponse.json({ error: "날짜와 내용을 입력해주세요." }, { status: 400 });
  }

  const eventType = type === "rehearsal" ? "rehearsal" : "memo";

  const db = getDb();
  const result = db
    .prepare("INSERT INTO calendar_events (date, title, type, userId, bandId) VALUES (?, ?, ?, ?, ?)")
    .run(date, title.trim(), eventType, auth.userId, auth.bandId);

  logActivity(auth.userId, "calendar_event_create", `${date} [${eventType}] ${title.trim()}`, auth.bandId);

  return NextResponse.json({
    event: {
      id: result.lastInsertRowid,
      date,
      title: title.trim(),
      type: eventType,
      userId: auth.userId,
      userName: auth.name,
    },
  });
}
