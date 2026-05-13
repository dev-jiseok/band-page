import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/session";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!auth.isAdmin) {
    return NextResponse.json({ error: "관리자만 조회 가능합니다." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const limit = 50;
  const offset = (page - 1) * limit;
  const action = searchParams.get("action") || "";

  const db = getDb();

  let where = "al.bandId = ?";
  const params: (string | number)[] = [auth.bandId];

  if (action) {
    where += " AND al.action = ?";
    params.push(action);
  }

  const total = db
    .prepare(`SELECT COUNT(*) as cnt FROM activity_logs al WHERE ${where}`)
    .get(...params) as { cnt: number };

  params.push(limit, offset);
  const logs = db
    .prepare(
      `SELECT al.id, al.userId, u.name as userName, al.action, al.detail, al.createdAt
       FROM activity_logs al
       JOIN users u ON al.userId = u.id
       WHERE ${where}
       ORDER BY al.createdAt DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params);

  return NextResponse.json({
    logs,
    total: total.cnt,
    page,
    totalPages: Math.ceil(total.cnt / limit),
  });
}
