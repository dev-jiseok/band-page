import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session.userId || !session.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { bandId } = await req.json();
  const db = getDb();

  const band = db.prepare("SELECT id, slug, name FROM bands WHERE id = ?").get(bandId) as { id: number; slug: string; name: string } | undefined;
  if (!band) {
    return NextResponse.json({ error: "밴드를 찾을 수 없습니다." }, { status: 404 });
  }

  session.bandId = band.id;
  session.bandSlug = band.slug;
  session.bandName = band.name;
  await session.save();

  return NextResponse.json({ ok: true, bandName: band.name, bandSlug: band.slug });
}
