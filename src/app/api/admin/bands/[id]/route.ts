import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/session";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if (!auth.ok || !auth.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const { name, slug } = await req.json();
  const db = getDb();

  const band = db.prepare("SELECT * FROM bands WHERE id = ?").get(Number(id));
  if (!band) {
    return NextResponse.json({ error: "밴드를 찾을 수 없습니다." }, { status: 404 });
  }

  if (slug) {
    if (!/^[a-z0-9-]+$/.test(slug)) {
      return NextResponse.json({ error: "슬러그는 영소문자, 숫자, -만 사용 가능합니다." }, { status: 400 });
    }
    const dup = db.prepare("SELECT id FROM bands WHERE slug = ? AND id != ?").get(slug, Number(id));
    if (dup) {
      return NextResponse.json({ error: "이미 사용 중인 슬러그입니다." }, { status: 409 });
    }
  }

  db.prepare("UPDATE bands SET name = COALESCE(?, name), slug = COALESCE(?, slug) WHERE id = ?")
    .run(name?.trim() || null, slug || null, Number(id));

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if (!auth.ok || !auth.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const db = getDb();

  const memberCount = db.prepare("SELECT COUNT(*) as cnt FROM users WHERE bandId = ?").get(Number(id)) as { cnt: number };
  if (memberCount.cnt > 0) {
    return NextResponse.json({ error: "멤버가 있는 밴드는 삭제할 수 없습니다. 멤버를 먼저 이동시켜주세요." }, { status: 400 });
  }

  db.prepare("DELETE FROM bands WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}
