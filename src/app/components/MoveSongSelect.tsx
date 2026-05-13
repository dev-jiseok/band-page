"use client";

import { useRouter } from "next/navigation";

interface MoveSongSelectProps {
  songId: number;
  currentRoundId: number | null;
  rounds: { id: number; name: string }[];
}

export default function MoveSongSelect({ songId, currentRoundId, rounds }: MoveSongSelectProps) {
  const router = useRouter();

  async function handleMove(e: React.ChangeEvent<HTMLSelectElement>) {
    e.preventDefault();
    e.stopPropagation();
    const newRoundId = e.target.value === "" ? null : Number(e.target.value);
    if (newRoundId === currentRoundId) return;

    const res = await fetch(`/api/songs/${songId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roundId: newRoundId }),
    });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <select
      value={currentRoundId ?? ""}
      onChange={handleMove}
      onClick={(e) => e.preventDefault()}
      className="text-[11px] text-gray-500 bg-gray-100 border border-gray-200 rounded px-1.5 py-0.5 cursor-pointer hover:bg-gray-200 transition-colors"
    >
      <option value="">미분류</option>
      {rounds.map((r) => (
        <option key={r.id} value={r.id}>{r.name}</option>
      ))}
    </select>
  );
}
