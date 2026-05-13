import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  const { username, name, password, bandSlug } = await req.json();

  if (!username || !name || !password) {
    return NextResponse.json({ error: "모든 항목을 입력해주세요." }, { status: 400 });
  }

  if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) {
    return NextResponse.json(
      { error: "아이디는 영문/숫자/._- 3~32자로 입력해주세요." },
      { status: 400 }
    );
  }

  if (password.length < 4) {
    return NextResponse.json(
      { error: "비밀번호는 4자 이상이어야 합니다." },
      { status: 400 }
    );
  }

  const db = getDb();

  const existing = db
    .prepare("SELECT id FROM users WHERE username = ?")
    .get(username);

  if (existing) {
    return NextResponse.json(
      { error: "이미 사용 중인 아이디입니다." },
      { status: 409 }
    );
  }

  const slug = bandSlug?.trim() || "jpop-band";
  const band = db.prepare("SELECT id, slug, name FROM bands WHERE slug = ?").get(slug) as { id: number; slug: string; name: string } | undefined;

  if (!band) {
    return NextResponse.json(
      { error: "존재하지 않는 밴드입니다." },
      { status: 400 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const result = db
    .prepare("INSERT INTO users (username, name, passwordHash, bandId) VALUES (?, ?, ?, ?)")
    .run(username, name, passwordHash, band.id);

  const session = await getSession();
  session.userId = Number(result.lastInsertRowid);
  session.username = username;
  session.name = name;
  session.isAdmin = false;
  session.bandId = band.id;
  session.bandSlug = band.slug;
  session.bandName = band.name;
  await session.save();

  return NextResponse.json({ ok: true });
}
