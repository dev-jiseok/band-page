import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/session";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if (!auth.ok || !auth.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const db = getDb();

  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(Number(id)) as { id: number; isSuperAdmin: number } | undefined;
  if (!user) {
    return NextResponse.json({ error: "유저를 찾을 수 없습니다." }, { status: 404 });
  }

  if ("bandId" in body) {
    const band = db.prepare("SELECT id FROM bands WHERE id = ?").get(body.bandId);
    if (!band) {
      return NextResponse.json({ error: "존재하지 않는 밴드입니다." }, { status: 400 });
    }
    db.prepare("UPDATE users SET bandId = ? WHERE id = ?").run(body.bandId, Number(id));
  }

  if ("isAdmin" in body) {
    db.prepare("UPDATE users SET isAdmin = ? WHERE id = ?").run(body.isAdmin ? 1 : 0, Number(id));
  }

  if ("isSuperAdmin" in body) {
    if (user.id === auth.userId && !body.isSuperAdmin) {
      return NextResponse.json({ error: "자기 자신의 슈퍼 관리자 권한은 해제할 수 없습니다." }, { status: 400 });
    }
    db.prepare("UPDATE users SET isSuperAdmin = ? WHERE id = ?").run(body.isSuperAdmin ? 1 : 0, Number(id));
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth();
  if (!auth.ok || !auth.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;

  if (Number(id) === auth.userId) {
    return NextResponse.json({ error: "자기 자신은 삭제할 수 없습니다." }, { status: 400 });
  }

  const db = getDb();
  db.prepare("DELETE FROM users WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}
