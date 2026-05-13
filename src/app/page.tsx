import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getDb } from "@/lib/db";
import Header from "./components/Header";
import RoundList from "./components/RoundList";
import { Song, Round } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await getSession();
  if (!session.userId) redirect("/login");

  const db = getDb();

  const bandId = session.bandId;

  const rounds = db
    .prepare(
      `SELECT r.*, u.name as createdByName
       FROM rounds r
       JOIN users u ON r.createdBy = u.id
       WHERE r.bandId = ?
       ORDER BY r.startDate DESC`
    )
    .all(bandId) as (Round & { createdByName: string })[];

  const songs = db
    .prepare(
      `SELECT
        s.id, s.title, s.artist, s.session, s.difficulty,
        s.youtubeUrl, s.memo, s.authorId, s.createdAt, s.roundId, s.picked,
        u.name as authorName,
        (SELECT COUNT(*) FROM votes WHERE songId = s.id AND value = 'O') as oCount,
        (SELECT COUNT(*) FROM votes WHERE songId = s.id AND value = 'X') as xCount,
        (SELECT COUNT(*) FROM comments WHERE songId = s.id) as commentCount,
        (SELECT value FROM votes WHERE songId = s.id AND userId = ?) as myVote
      FROM songs s
      JOIN users u ON s.authorId = u.id
      WHERE s.bandId = ?
      ORDER BY s.createdAt DESC`
    )
    .all(session.userId, bandId) as Song[];

  return (
    <div className="min-h-screen">
      <Header userName={session.name} isAdmin={session.isAdmin || false} isSuperAdmin={session.isSuperAdmin || false} bandName={session.bandName} bandId={session.bandId} />
      <main className="max-w-3xl mx-auto px-4 py-6">
        <RoundList
          rounds={rounds}
          songs={songs}
          isAdmin={session.isAdmin || false}
        />
      </main>
    </div>
  );
}
