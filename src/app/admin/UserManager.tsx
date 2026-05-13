"use client";

import { useState, useEffect, useCallback } from "react";

interface User {
  id: number;
  username: string;
  name: string;
  isAdmin: number;
  isSuperAdmin: number;
  bandId: number | null;
  bandName: string | null;
  bandSlug: string | null;
  createdAt: string;
}

interface Band {
  id: number;
  slug: string;
  name: string;
}

export default function UserManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [bands, setBands] = useState<Band[]>([]);
  const [filterBandId, setFilterBandId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBands = useCallback(async () => {
    const res = await fetch("/api/bands");
    if (res.ok) setBands(await res.json());
  }, []);

  const loadUsers = useCallback(async () => {
    const url = filterBandId
      ? `/api/admin/users?bandId=${filterBandId}`
      : "/api/admin/users";
    const res = await fetch(url);
    if (res.ok) setUsers(await res.json());
    setLoading(false);
  }, [filterBandId]);

  useEffect(() => { loadBands(); }, [loadBands]);
  useEffect(() => { setLoading(true); loadUsers(); }, [loadUsers]);

  async function toggleAdmin(user: User) {
    setError("");
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAdmin: user.isAdmin ? false : true }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
    } else {
      await loadUsers();
    }
  }

  async function toggleSuperAdmin(user: User) {
    setError("");
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isSuperAdmin: user.isSuperAdmin ? false : true }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
    } else {
      await loadUsers();
    }
  }

  async function changeBand(userId: number, bandId: number) {
    setError("");
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bandId }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
    } else {
      await loadUsers();
    }
  }

  async function deleteUser(user: User) {
    if (!confirm(`"${user.name}" (${user.username}) 유저를 삭제하시겠습니까? 이 유저의 모든 데이터(곡, 투표, 댓글 등)도 함께 삭제됩니다.`)) return;
    setError("");
    const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
    } else {
      await loadUsers();
    }
  }

  if (loading) return <div className="text-sm text-gray-500">로딩 중...</div>;

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 text-red-600 text-sm rounded-lg p-3">{error}</div>
      )}

      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">총 {users.length}명</span>
          <select
            value={filterBandId}
            onChange={(e) => setFilterBandId(e.target.value)}
            className="text-sm rounded-lg border border-gray-300 px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">전체 밴드</option>
            {bands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        {users.map((user) => (
          <div key={user.id} className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-gray-900">{user.name}</span>
                  <span className="text-xs text-gray-400 font-mono">{user.username}</span>
                  {user.isSuperAdmin === 1 && (
                    <span className="text-xs px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded">슈퍼관리자</span>
                  )}
                  {user.isAdmin === 1 && !user.isSuperAdmin && (
                    <span className="text-xs px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded">관리자</span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-gray-500">밴드:</span>
                  <select
                    value={user.bandId || ""}
                    onChange={(e) => changeBand(user.id, Number(e.target.value))}
                    className="text-xs rounded border border-gray-300 px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    {bands.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <button
                  onClick={() => toggleAdmin(user)}
                  className={`px-2 py-1 text-xs rounded-md transition-colors ${
                    user.isAdmin
                      ? "bg-blue-100 text-blue-700 hover:bg-blue-200"
                      : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                  }`}
                  title={user.isAdmin ? "관리자 해제" : "관리자 지정"}
                >
                  관리자 {user.isAdmin ? "ON" : "OFF"}
                </button>
                <button
                  onClick={() => toggleSuperAdmin(user)}
                  className={`px-2 py-1 text-xs rounded-md transition-colors ${
                    user.isSuperAdmin
                      ? "bg-purple-100 text-purple-700 hover:bg-purple-200"
                      : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                  }`}
                  title={user.isSuperAdmin ? "슈퍼관리자 해제" : "슈퍼관리자 지정"}
                >
                  슈퍼 {user.isSuperAdmin ? "ON" : "OFF"}
                </button>
                <button
                  onClick={() => deleteUser(user)}
                  className="px-2 py-1 text-xs text-red-600 bg-red-50 rounded-md hover:bg-red-100"
                >
                  삭제
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
