import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/session";

export async function GET() {
  const auth = await requireAuth();
  if (!auth.ok || !auth.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb();
  const bands = db.prepare(`
    SELECT b.*,
      (SELECT COUNT(*) FROM users WHERE bandId = b.id) as memberCount,
      (SELECT COUNT(*) FROM songs WHERE bandId = b.id) as songCount
    FROM bands b ORDER BY b.id
  `).all();

  return NextResponse.json(bands);
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.ok || !auth.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { name, slug } = await req.json();

  if (!name?.trim() || !slug?.trim()) {
    return NextResponse.json({ error: "밴드명과 슬러그를 입력해주세요." }, { status: 400 });
  }

  if (!/^[a-z0-9-]+$/.test(slug)) {
    return NextResponse.json({ error: "슬러그는 영소문자, 숫자, -만 사용 가능합니다." }, { status: 400 });
  }

  const db = getDb();

  const existing = db.prepare("SELECT id FROM bands WHERE slug = ?").get(slug);
  if (existing) {
    return NextResponse.json({ error: "이미 사용 중인 슬러그입니다." }, { status: 409 });
  }

  const result = db.prepare("INSERT INTO bands (slug, name) VALUES (?, ?)").run(slug, name.trim());

  return NextResponse.json({ id: result.lastInsertRowid, slug, name: name.trim() });
}
