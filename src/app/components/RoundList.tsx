"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import SongCard from "./SongCard";
import { Song, Round } from "@/lib/types";

interface RoundWithMeta extends Round {
  createdByName: string;
}

interface RoundListProps {
  rounds: RoundWithMeta[];
  songs: Song[];
  isAdmin: boolean;
}

function formatPeriod(start: string, end: string) {
  const s = new Date(start);
  const e = new Date(end);
  const sm = s.getMonth() + 1;
  const sd = s.getDate();
  const em = e.getMonth() + 1;
  const ed = e.getDate();
  if (sm === em) return `${sm}/${sd} ~ ${em}/${ed}`;
  return `${sm}/${sd} ~ ${em}/${ed}`;
}

function isActive(start: string, end: string) {
  const today = new Date().toISOString().slice(0, 10);
  return today >= start && today <= end;
}

export default function RoundList({ rounds, songs, isAdmin }: RoundListProps) {
  const roundOptions = rounds.map((r) => ({ id: r.id, name: r.name }));
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [expandedRound, setExpandedRound] = useState<number | null>(null);

  const unassigned = songs.filter((s) => !s.roundId).sort((a, b) => b.picked - a.picked);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCreating(true);

    try {
      const res = await fetch("/api/rounds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, startDate, endDate }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      setShowCreate(false);
      setName("");
      setStartDate("");
      setEndDate("");
      router.refresh();
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(roundId: number) {
    if (!confirm("이 라운드를 삭제하시겠습니까? 곡은 삭제되지 않고 미분류로 이동합니다.")) return;
    await fetch(`/api/rounds/${roundId}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">곡 투표</h1>
        {isAdmin && (
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors shadow-sm"
          >
            <span className="text-lg leading-none">+</span>
            라운드 만들기
          </button>
        )}
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 space-y-4">
          {error && <div className="bg-red-50 text-red-600 text-sm rounded-lg p-3">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">라운드 이름</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 5월 합주곡"
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">시작일</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">종료일</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              {creating ? "생성 중..." : "생성"}
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
            >
              취소
            </button>
          </div>
        </form>
      )}

      {rounds.length === 0 && unassigned.length === 0 && (
        <div className="text-center py-20">
          <div className="text-5xl mb-4">🎵</div>
          <h2 className="text-lg font-semibold text-gray-700 mb-2">아직 라운드가 없어요</h2>
          <p className="text-gray-500">관리자가 연습 기간 라운드를 만들면 곡 제안을 시작할 수 있어요.</p>
        </div>
      )}

      {rounds.map((round) => {
        const roundSongs = songs.filter((s) => s.roundId === round.id).sort((a, b) => b.picked - a.picked);
        const active = isActive(round.startDate, round.endDate);
        const expanded = expandedRound === round.id;

        return (
          <div key={round.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <button
              onClick={() => setExpandedRound(expanded ? null : round.id)}
              className="w-full px-5 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="text-left min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-bold text-gray-900">{round.name}</h2>
                    {active && (
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full">진행중</span>
                    )}
                    <span className="text-xs text-gray-400">{roundSongs.length}곡</span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {formatPeriod(round.startDate, round.endDate)}
                  </p>
                </div>
              </div>
              <span className={`text-gray-400 transition-transform ${expanded ? "rotate-180" : ""}`}>
                ▾
              </span>
            </button>

            {!expanded && roundSongs.filter((s) => s.picked).length > 0 && (
              <div className="px-5 pb-3 flex flex-wrap gap-2">
                {roundSongs.filter((s) => s.picked).map((song) => (
                  <Link
                    key={song.id}
                    href={`/songs/${song.id}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-200 rounded-full text-xs font-medium text-amber-800 hover:bg-amber-100 transition-colors"
                  >
                    <span className="text-amber-500">♪</span>
                    {song.title} - {song.artist}
                  </Link>
                ))}
              </div>
            )}

            {expanded && (
              <div className="px-5 pb-5 border-t border-gray-100 pt-4">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-gray-500">{roundSongs.length}곡 제안됨</span>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/songs/new?roundId=${round.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-500 text-white rounded-lg text-xs font-medium hover:bg-blue-600 transition-colors"
                    >
                      + 곡 제안
                    </Link>
                    {isAdmin && (
                      <button
                        onClick={() => handleDelete(round.id)}
                        className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                      >
                        삭제
                      </button>
                    )}
                  </div>
                </div>

                {roundSongs.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <p className="text-sm">아직 제안된 곡이 없어요</p>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {roundSongs.map((song) => (
                      <SongCard key={song.id} song={song} isAdmin={isAdmin} rounds={roundOptions} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      {unassigned.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-gray-900">미분류</h2>
              <span className="text-xs text-gray-400">{unassigned.length}곡</span>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">라운드에 속하지 않은 곡</p>
          </div>
          <div className="px-5 pb-5 pt-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {unassigned.map((song) => (
                <SongCard key={song.id} song={song} isAdmin={isAdmin} rounds={roundOptions} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
