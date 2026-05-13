"use client";

import { useRouter } from "next/navigation";

interface PickSongButtonProps {
  songId: number;
  picked: boolean;
}

export default function PickSongButton({ songId, picked }: PickSongButtonProps) {
  const router = useRouter();

  async function handleToggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const res = await fetch(`/api/songs/${songId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ picked: !picked }),
    });
    if (res.ok) {
      router.refresh();
    }
  }

  return (
    <button
      onClick={handleToggle}
      className={`text-[11px] font-medium px-2 py-0.5 rounded transition-colors ${
        picked
          ? "bg-amber-500 text-white hover:bg-amber-600"
          : "bg-gray-100 text-gray-500 hover:bg-amber-100 hover:text-amber-600"
      }`}
    >
      {picked ? "확정 해제" : "확정"}
    </button>
  );
}
