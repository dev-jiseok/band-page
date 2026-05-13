import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/session";
import { getDb } from "@/lib/db";
import { Song, Vote, Comment, SESSION_COLORS, Session } from "@/lib/types";
import { extractYoutubeId } from "@/lib/youtube";
import VoteSection from "@/app/components/VoteSection";
import YoutubePlayer from "@/app/components/YoutubePlayer";
import CommentSection from "@/app/components/CommentSection";
import DeleteSongButton from "./DeleteSongButton";

export const dynamic = "force-dynamic";

export default async function SongDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session.userId) redirect("/login");

  const { id } = await params;
  const db = getDb();

  const song = db
    .prepare(
      `SELECT
        s.id, s.title, s.artist, s.session, s.difficulty,
        s.youtubeUrl, s.memo, s.authorId, s.createdAt,
        u.name as authorName,
        (SELECT COUNT(*) FROM votes WHERE songId = s.id AND value = 'O') as oCount,
        (SELECT COUNT(*) FROM votes WHERE songId = s.id AND value = 'X') as xCount,
        (SELECT COUNT(*) FROM comments WHERE songId = s.id) as commentCount,
        (SELECT value FROM votes WHERE songId = s.id AND userId = ?) as myVote
      FROM songs s
      JOIN users u ON s.authorId = u.id
      WHERE s.id = ?`
    )
    .get(session.userId, id) as Song | undefined;

  if (!song) notFound();

  const votes = db
    .prepare(
      `SELECT v.id, v.value, v.userId, u.name as userName, v.songId
       FROM votes v JOIN users u ON v.userId = u.id
       WHERE v.songId = ?`
    )
    .all(id) as Vote[];

  const comments = db
    .prepare(
      `SELECT c.id, c.body, c.userId, u.name as userName, c.songId, c.createdAt
       FROM comments c JOIN users u ON c.userId = u.id
       WHERE c.songId = ?
       ORDER BY c.createdAt ASC`
    )
    .all(id) as Comment[];

  const youtubeId = song.youtubeUrl
    ? extractYoutubeId(song.youtubeUrl)
    : null;
  const sessionColor =
    SESSION_COLORS[song.session as Session] || SESSION_COLORS["그 외"];

  const isAdmin = session.isAdmin || false;
  const canDelete = song.authorId === session.userId || isAdmin;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link
            href="/"
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            ← 목록
          </Link>
          {canDelete && <DeleteSongButton songId={song.id} />}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {youtubeId ? (
          <YoutubePlayer videoId={youtubeId} originalUrl={song.youtubeUrl!} />
        ) : song.youtubeUrl ? (
          <a
            href={song.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-blue-500 hover:underline text-sm"
          >
            🔗 유튜브 링크 열기
          </a>
        ) : null}

        <div className={`rounded-xl p-5 shadow-sm ${song.picked ? "bg-amber-50/50 border-2 border-amber-400" : "bg-white border border-gray-100"}`}>
          {song.picked === 1 && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500 text-white text-xs font-bold rounded-full mb-3">
              합주곡 확정
            </div>
          )}
          <div className="mb-3">
            <h1 className="text-xl font-bold text-gray-900">{song.title}</h1>
            <p className="text-gray-500">{song.artist}</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap mb-4">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${sessionColor}`}
            >
              {song.session}
            </span>
            <span className="text-yellow-500 text-sm">
              {"★".repeat(song.difficulty)}
              {"☆".repeat(5 - song.difficulty)}
            </span>
            <span className="text-sm text-gray-400">
              제안: {song.authorName}
            </span>
          </div>

          {song.memo && (
            <div className="bg-gray-50 rounded-lg p-3 mb-4">
              <p className="text-sm text-gray-600 whitespace-pre-wrap">
                {song.memo}
              </p>
            </div>
          )}

        </div>

        <VoteSection
          songId={song.id}
          oCount={song.oCount}
          xCount={song.xCount}
          myVote={song.myVote}
          initialVotes={votes}
          currentUserName={session.name!}
          currentUserId={session.userId}
        />

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <CommentSection
            songId={song.id}
            initialComments={comments}
            currentUserId={session.userId}
            isAdmin={isAdmin}
          />
        </div>
      </main>
    </div>
  );
}
