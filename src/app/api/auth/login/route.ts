import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";
import { logActivity } from "@/lib/log";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  const { username, password } = await req.json();

  if (!username || !password) {
    return NextResponse.json(
      { error: "아이디와 비밀번호를 입력해주세요." },
      { status: 400 }
    );
  }

  const db = getDb();
  const user = db
    .prepare("SELECT u.id, u.username, u.name, u.passwordHash, u.isAdmin, u.isSuperAdmin, u.bandId, b.slug as bandSlug, b.name as bandName FROM users u LEFT JOIN bands b ON u.bandId = b.id WHERE u.username = ?")
    .get(username) as { id: number; username: string; name: string; passwordHash: string; isAdmin: number; isSuperAdmin: number; bandId: number; bandSlug: string; bandName: string } | undefined;

  if (!user) {
    return NextResponse.json(
      { error: "아이디 또는 비밀번호가 틀렸습니다." },
      { status: 401 }
    );
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return NextResponse.json(
      { error: "아이디 또는 비밀번호가 틀렸습니다." },
      { status: 401 }
    );
  }

  const session = await getSession();
  session.userId = user.id;
  session.username = user.username;
  session.name = user.name;
  session.isAdmin = user.isAdmin === 1;
  session.isSuperAdmin = user.isSuperAdmin === 1;
  session.bandId = user.bandId;
  session.bandSlug = user.bandSlug;
  session.bandName = user.bandName;
  await session.save();

  logActivity(user.id, "login");

  return NextResponse.json({ ok: true });
}
