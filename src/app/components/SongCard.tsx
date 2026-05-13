import Link from "next/link";
import { Song, SESSION_COLORS, Session } from "@/lib/types";
import { extractYoutubeId, getYoutubeThumbnail } from "@/lib/youtube";
import VoteButtons from "./VoteButtons";
import MoveSongSelect from "./MoveSongSelect";
import PickSongButton from "./PickSongButton";

function DifficultyStars({ difficulty }: { difficulty: number }) {
  return (
    <span className="text-yellow-500 text-sm tracking-tight">
      {"★".repeat(difficulty)}
      {"☆".repeat(5 - difficulty)}
    </span>
  );
}

interface SongCardProps {
  song: Song;
  isAdmin?: boolean;
  rounds?: { id: number; name: string }[];
}

export default function SongCard({ song, isAdmin, rounds }: SongCardProps) {
  const youtubeId = song.youtubeUrl ? extractYoutubeId(song.youtubeUrl) : null;
  const thumbnail = youtubeId ? getYoutubeThumbnail(youtubeId) : null;
  const sessionColor =
    SESSION_COLORS[song.session as Session] || SESSION_COLORS["그 외"];
  const isPicked = song.picked === 1;

  return (
    <div className="relative h-full">
      <Link href={`/songs/${song.id}`} className="block group h-full">
        <div className={`rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow h-full flex flex-col ${
          isPicked
            ? "border-2 border-amber-400 bg-amber-50/30 ring-1 ring-amber-200"
            : "border border-gray-100 bg-white"
        }`}>
          <div className="relative aspect-video bg-gray-100 shrink-0">
            {thumbnail ? (
              <>
                <img
                  src={thumbnail}
                  alt={`${song.title} - ${song.artist}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                  <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity">
                    <svg className="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-4xl text-gray-300">🎵</span>
              </div>
            )}

            {isPicked && (
              <div className="absolute top-0 left-0 bg-amber-500 text-white text-[11px] font-bold px-3 py-1 rounded-br-lg shadow-sm">
                합주곡 확정
              </div>
            )}
          </div>

          <div className="p-4 flex flex-col flex-1">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="min-w-0">
                <h3 className="font-bold text-gray-900 truncate text-base">
                  {song.title}
                </h3>
                <p className="text-sm text-gray-500 truncate">{song.artist}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${sessionColor}`}
              >
                {song.session}
              </span>
              <DifficultyStars difficulty={song.difficulty} />
              <span className="text-xs text-gray-400">
                {song.authorName}
              </span>
            </div>

            {song.memo && (
              <p className="text-sm text-gray-600 mb-3 line-clamp-2 whitespace-pre-wrap">
                {song.memo}
              </p>
            )}

            <div className="flex items-center justify-between mt-auto">
              <VoteButtons
                songId={song.id}
                oCount={song.oCount}
                xCount={song.xCount}
                myVote={song.myVote}
              />
              {song.commentCount > 0 && (
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  💬 {song.commentCount}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>

      {isAdmin && (
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
          <PickSongButton songId={song.id} picked={isPicked} />
          {rounds && rounds.length > 0 && (
            <MoveSongSelect
              songId={song.id}
              currentRoundId={song.roundId}
              rounds={rounds}
            />
          )}
        </div>
      )}
    </div>
  );
}
