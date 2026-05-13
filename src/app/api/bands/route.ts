import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  const db = getDb();
  const bands = db.prepare("SELECT id, slug, name FROM bands ORDER BY id").all();
  return NextResponse.json(bands);
}
