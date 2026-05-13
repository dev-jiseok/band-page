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
  const votes = db
    .prepare(
      `SELECT sv.id, sv.date, sv.value, sv.timeSlot, sv.userId, u.name as userName
       FROM schedule_votes sv
       JOIN users u ON sv.userId = u.id
       WHERE sv.date >= ? AND sv.date <= ? AND sv.bandId = ?
       ORDER BY sv.date ASC`
    )
    .all(startDate, endDate, auth.bandId);

  return NextResponse.json({ votes });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { date, value, timeSlot } = await req.json();

  if (!date || (value !== "O" && value !== "X")) {
    return NextResponse.json({ error: "date, value(O/X) 필수" }, { status: 400 });
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id, value FROM schedule_votes WHERE date = ? AND userId = ? AND bandId = ?")
    .get(date, auth.userId, auth.bandId) as { id: number; value: string } | undefined;

  if (existing) {
    if (existing.value === value) {
      db.prepare("DELETE FROM schedule_votes WHERE id = ?").run(existing.id);
      logActivity(auth.userId, "schedule_vote_remove", `${date} (${value} 취소)`, auth.bandId);
      return NextResponse.json({ action: "removed" });
    } else {
      db.prepare("UPDATE schedule_votes SET value = ?, timeSlot = ? WHERE id = ?").run(
        value,
        timeSlot || "",
        existing.id
      );
      logActivity(auth.userId, "schedule_vote_change", `${date} (${existing.value}→${value})`, auth.bandId);
      return NextResponse.json({ action: "changed", value });
    }
  } else {
    db.prepare(
      "INSERT INTO schedule_votes (date, value, timeSlot, userId, bandId) VALUES (?, ?, ?, ?, ?)"
    ).run(date, value, timeSlot || "", auth.userId, auth.bandId);
    logActivity(auth.userId, "schedule_vote_create", `${date} (${value})`, auth.bandId);
    return NextResponse.json({ action: "created", value });
  }
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { date, timeSlot } = await req.json();

  if (!date) {
    return NextResponse.json({ error: "date 필수" }, { status: 400 });
  }

  const db = getDb();
  db.prepare("UPDATE schedule_votes SET timeSlot = ? WHERE date = ? AND userId = ? AND bandId = ?").run(
    timeSlot || "",
    date,
    auth.userId,
    auth.bandId
  );

  return NextResponse.json({ ok: true });
}
