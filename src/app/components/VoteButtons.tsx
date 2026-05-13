"use client";

import { useState } from "react";

interface VoteButtonsProps {
  songId: number;
  oCount: number;
  xCount: number;
  myVote: "O" | "X" | null;
}

export default function VoteButtons({
  songId,
  oCount: initialO,
  xCount: initialX,
  myVote: initialVote,
}: VoteButtonsProps) {
  const [oCount, setOCount] = useState(initialO);
  const [xCount, setXCount] = useState(initialX);
  const [myVote, setMyVote] = useState(initialVote);
  const [loading, setLoading] = useState(false);

  async function handleVote(value: "O" | "X", e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (loading) return;

    const prevO = oCount;
    const prevX = xCount;
    const prevVote = myVote;

    if (myVote === value) {
      setMyVote(null);
      if (value === "O") setOCount((c) => c - 1);
      else setXCount((c) => c - 1);
    } else {
      if (myVote === "O") setOCount((c) => c - 1);
      if (myVote === "X") setXCount((c) => c - 1);
      setMyVote(value);
      if (value === "O") setOCount((c) => c + 1);
      else setXCount((c) => c + 1);
    }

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
    } finally {
      setLoading(false);
    }
  }

  return (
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
  );
}
