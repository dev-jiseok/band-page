"use client";

import { useState } from "react";
import { Vote } from "@/lib/types";

interface VoteSectionProps {
  songId: number;
  oCount: number;
  xCount: number;
  myVote: "O" | "X" | null;
  initialVotes: Vote[];
  currentUserName: string;
  currentUserId: number;
}

export default function VoteSection({
  songId,
  oCount: initialO,
  xCount: initialX,
  myVote: initialVote,
  initialVotes,
  currentUserName,
  currentUserId,
}: VoteSectionProps) {
  const [oCount, setOCount] = useState(initialO);
  const [xCount, setXCount] = useState(initialX);
  const [myVote, setMyVote] = useState(initialVote);
  const [votes, setVotes] = useState<Vote[]>(initialVotes);
  const [loading, setLoading] = useState(false);

  const oVoters = votes.filter((v) => v.value === "O");
  const xVoters = votes.filter((v) => v.value === "X");

  function updateVotesLocally(newVote: "O" | "X" | null, prevVote: "O" | "X" | null) {
    setVotes((prev) => {
      let updated = prev.filter((v) => v.userId !== currentUserId);
      if (newVote) {
        updated = [
          ...updated,
          {
            id: Date.now(),
            value: newVote,
            userId: currentUserId,
            userName: currentUserName,
            songId,
          },
        ];
      }
      return updated;
    });
  }

  async function handleVote(value: "O" | "X", e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;

    const prevO = oCount;
    const prevX = xCount;
    const prevVote = myVote;
    const prevVotes = votes;

    let newVote: "O" | "X" | null;

    if (myVote === value) {
      newVote = null;
      setMyVote(null);
      if (value === "O") setOCount((c) => c - 1);
      else setXCount((c) => c - 1);
    } else {
      newVote = value;
      if (myVote === "O") setOCount((c) => c - 1);
      if (myVote === "X") setXCount((c) => c - 1);
      setMyVote(value);
      if (value === "O") setOCount((c) => c + 1);
      else setXCount((c) => c + 1);
    }

    updateVotesLocally(newVote, prevVote);

    setLoading(true);
    try {
      const res = await fetch(`/api/songs/${songId}/votes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setOCount(prevO);
      setXCount(prevX);
      setMyVote(prevVote);
      setVotes(prevVotes);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => handleVote("O", e)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-all ${
              myVote === "O"
                ? "bg-emerald-500 text-white shadow-md scale-105"
                : "bg-gray-100 text-gray-600 hover:bg-emerald-50 hover:text-emerald-600"
            }`}
          >
            <span>⭕</span>
            <span>{oCount}</span>
          </button>
          <button
            onClick={(e) => handleVote("X", e)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-all ${
              myVote === "X"
                ? "bg-red-500 text-white shadow-md scale-105"
                : "bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-600"
            }`}
          >
            <span>❌</span>
            <span>{xCount}</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <h2 className="font-bold text-gray-900 mb-3">투표 현황</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <span className="text-emerald-500 font-semibold">⭕ 가능</span>
              <span className="text-sm text-gray-400">({oVoters.length})</span>
            </div>
            {oVoters.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {oVoters.map((v) => (
                  <span
                    key={`${v.userId}-${v.value}`}
                    className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium"
                  >
                    {v.userName}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">아직 없음</p>
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <span className="text-red-500 font-semibold">❌ 어려움</span>
              <span className="text-sm text-gray-400">({xVoters.length})</span>
            </div>
            {xVoters.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {xVoters.map((v) => (
                  <span
                    key={`${v.userId}-${v.value}`}
                    className="inline-flex items-center px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-xs font-medium"
                  >
                    {v.userName}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">아직 없음</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
