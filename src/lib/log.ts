import { getDb } from "@/lib/db";

export function logActivity(userId: number, action: string, detail?: string, bandId?: number) {
  const db = getDb();
  db.prepare("INSERT INTO activity_logs (userId, action, detail, bandId) VALUES (?, ?, ?, ?)").run(
    userId,
    action,
    detail || null,
    bandId || null
  );
}
