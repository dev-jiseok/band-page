"use client";

import { useRouter } from "next/navigation";

export default function DeleteSongButton({ songId }: { songId: number }) {
  const router = useRouter();

  async function handleDelete() {
    if (!confirm("이 곡을 삭제하시겠습니까?\n투표와 댓글도 모두 삭제됩니다."))
      return;

    const res = await fetch(`/api/songs/${songId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      alert("삭제에 실패했습니다.");
    }
  }

  return (
    <button
      onClick={handleDelete}
      className="text-sm text-red-400 hover:text-red-600 transition-colors"
    >
      삭제
    </button>
  );
}
