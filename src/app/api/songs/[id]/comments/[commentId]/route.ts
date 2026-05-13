import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/session";
import { logActivity } from "@/lib/log";

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; commentId: string }> }
) {
  const auth = await requireAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, commentId } = await params;
  const db = getDb();

  const comment = db
    .prepare("SELECT userId FROM comments WHERE id = ? AND songId = ?")
    .get(commentId, id) as { userId: number } | undefined;

  if (!comment) {
    return NextResponse.json(
      { error: "댓글을 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  if (comment.userId !== auth.userId && !auth.isAdmin) {
    return NextResponse.json(
      { error: "본인의 댓글만 삭제할 수 있습니다." },
      { status: 403 }
    );
  }

  const commentBody = db.prepare("SELECT body FROM comments WHERE id = ?").get(commentId) as { body: string } | undefined;
  db.prepare("DELETE FROM comments WHERE id = ?").run(commentId);
  logActivity(auth.userId, "comment_delete", commentBody ? commentBody.body.slice(0, 50) : `id:${commentId}`, auth.bandId);
  return NextResponse.json({ ok: true });
}
