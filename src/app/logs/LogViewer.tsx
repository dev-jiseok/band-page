"use client";

import { useState, useEffect, useCallback } from "react";

interface LogEntry {
  id: number;
  userId: number;
  userName: string;
  action: string;
  detail: string | null;
  createdAt: string;
}

const ACTION_LABELS: Record<string, string> = {
  login: "로그인",
  song_create: "곡 제안",
  song_delete: "곡 삭제",
  vote_create: "곡 투표",
  vote_change: "투표 변경",
  vote_remove: "투표 취소",
  comment_create: "댓글 작성",
  comment_delete: "댓글 삭제",
  schedule_vote_create: "일정 투표",
  schedule_vote_change: "일정 투표 변경",
  schedule_vote_remove: "일정 투표 취소",
  calendar_event_create: "캘린더 추가",
  calendar_event_delete: "캘린더 삭제",
  round_create: "라운드 생성",
  round_delete: "라운드 삭제",
  song_move: "곡 이동",
  song_pick: "합주곡 확정",
};

const ACTION_COLORS: Record<string, string> = {
  login: "bg-green-100 text-green-700",
  song_create: "bg-blue-100 text-blue-700",
  song_delete: "bg-red-100 text-red-700",
  vote_create: "bg-purple-100 text-purple-700",
  vote_change: "bg-purple-100 text-purple-700",
  vote_remove: "bg-gray-100 text-gray-600",
  comment_create: "bg-yellow-100 text-yellow-700",
  comment_delete: "bg-red-100 text-red-700",
  schedule_vote_create: "bg-emerald-100 text-emerald-700",
  schedule_vote_change: "bg-emerald-100 text-emerald-700",
  schedule_vote_remove: "bg-gray-100 text-gray-600",
  calendar_event_create: "bg-amber-100 text-amber-700",
  calendar_event_delete: "bg-red-100 text-red-700",
  round_create: "bg-indigo-100 text-indigo-700",
  round_delete: "bg-red-100 text-red-700",
  song_move: "bg-indigo-100 text-indigo-700",
  song_pick: "bg-amber-100 text-amber-700",
};

export default function LogViewer() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page) });
    if (filter) params.set("action", filter);
    const res = await fetch(`/api/logs?${params}`);
    if (res.ok) {
      const data = await res.json();
      setLogs(data.logs);
      setTotalPages(data.totalPages);
      setTotal(data.total);
    }
    setLoading(false);
  }, [page, filter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  function formatDate(iso: string) {
    const d = new Date(iso + "Z");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    return `${mm}/${dd} ${hh}:${mi}`;
  }

  const actionOptions = Object.entries(ACTION_LABELS);

  return (
    <div>
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <select
          value={filter}
          onChange={(e) => { setFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
        >
          <option value="">전체 ({total})</option>
          {actionOptions.map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
        <button
          onClick={fetchLogs}
          className="px-3 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          새로고침
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">로딩 중...</div>
      ) : logs.length === 0 ? (
        <div className="text-center py-12 text-gray-400">로그가 없습니다.</div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="divide-y divide-gray-100">
              {logs.map((log) => (
                <div key={log.id} className="px-4 py-3 flex items-start gap-3">
                  <div className="shrink-0 text-xs text-gray-400 w-14 pt-0.5">
                    {formatDate(log.createdAt)}
                  </div>
                  <div className="shrink-0">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${ACTION_COLORS[log.action] || "bg-gray-100 text-gray-600"}`}>
                      {ACTION_LABELS[log.action] || log.action}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="font-medium text-sm text-gray-900">{log.userName}</span>
                    {log.detail && (
                      <span className="text-sm text-gray-500 ml-2 break-all">{log.detail}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-4">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 disabled:opacity-30 hover:bg-gray-50 transition-colors"
              >
                이전
              </button>
              <span className="text-sm text-gray-500">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 disabled:opacity-30 hover:bg-gray-50 transition-colors"
              >
                다음
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
