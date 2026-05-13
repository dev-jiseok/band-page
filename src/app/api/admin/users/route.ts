import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/session";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok || !auth.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const bandId = searchParams.get("bandId");

  const db = getDb();

  let query = `
    SELECT u.id, u.username, u.name, u.isAdmin, u.isSuperAdmin, u.bandId, b.name as bandName, b.slug as bandSlug, u.createdAt
    FROM users u
    LEFT JOIN bands b ON u.bandId = b.id
  `;
  const params: number[] = [];

  if (bandId) {
    query += " WHERE u.bandId = ?";
    params.push(Number(bandId));
  }

  query += " ORDER BY u.id";

  const users = db.prepare(query).all(...params);
  return NextResponse.json(users);
}
