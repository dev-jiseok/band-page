"use client";

import { useState } from "react";
import { Comment } from "@/lib/types";

interface CommentSectionProps {
  songId: number;
  initialComments: Comment[];
  currentUserId: number;
  isAdmin?: boolean;
}

export default function CommentSection({
  songId,
  initialComments,
  currentUserId,
  isAdmin = false,
}: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/songs/${songId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: body.trim() }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setComments((prev) => [...prev, data.comment]);
      setBody("");
    } catch {
      alert("댓글 등록에 실패했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(commentId: number) {
    if (!confirm("댓글을 삭제하시겠습니까?")) return;

    const prev = comments;
    setComments((c) => c.filter((x) => x.id !== commentId));

    try {
      const res = await fetch(
        `/api/songs/${songId}/comments/${commentId}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error();
    } catch {
      setComments(prev);
      alert("삭제에 실패했습니다.");
    }
  }

  function formatDate(dateStr: string) {
    const d = new Date(dateStr);
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const hour = d.getHours().toString().padStart(2, "0");
    const min = d.getMinutes().toString().padStart(2, "0");
    return `${month}/${day} ${hour}:${min}`;
  }

  return (
    <div>
      <h2 className="font-bold text-gray-900 mb-3">
        댓글 {comments.length > 0 && <span className="text-gray-400 font-normal">({comments.length})</span>}
      </h2>

      {comments.length === 0 && (
        <p className="text-sm text-gray-400 mb-4">아직 댓글이 없습니다.</p>
      )}

      <div className="space-y-3 mb-4">
        {comments.map((c) => (
          <div key={c.id} className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-700">
                  {c.userName}
                </span>
                <span className="text-xs text-gray-400">
                  {formatDate(c.createdAt)}
                </span>
              </div>
              {(c.userId === currentUserId || isAdmin) && (
                <button
                  onClick={() => handleDelete(c.id)}
                  className="text-xs text-gray-400 hover:text-red-500 transition-colors"
                >
                  삭제
                </button>
              )}
            </div>
            <p className="text-sm text-gray-600 whitespace-pre-wrap">
              {c.body}
            </p>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="의견을 남겨주세요..."
          className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <button
          type="submit"
          disabled={!body.trim() || submitting}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          등록
        </button>
      </form>
    </div>
  );
}
