"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Band {
  id: number;
  slug: string;
  name: string;
  memberCount: number;
  songCount: number;
  createdAt: string;
}

export default function BandManager() {
  const router = useRouter();
  const [bands, setBands] = useState<Band[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/bands");
    if (res.ok) setBands(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCreating(true);
    const res = await fetch("/api/admin/bands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName, slug: newSlug }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
    } else {
      setNewName("");
      setNewSlug("");
      setShowCreate(false);
      await load();
    }
    setCreating(false);
  }

  async function handleUpdate(id: number) {
    setError("");
    const res = await fetch(`/api/admin/bands/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName, slug: editSlug }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
    } else {
      setEditingId(null);
      await load();
    }
  }

  async function handleEnter(bandId: number) {
    await fetch("/api/admin/switch-band", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bandId }),
    });
    router.push("/");
    router.refresh();
  }

  async function handleDelete(id: number, name: string) {
    if (!confirm(`"${name}" 밴드를 삭제하시겠습니까?`)) return;
    setError("");
    const res = await fetch(`/api/admin/bands/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error);
    } else {
      await load();
    }
  }

  if (loading) return <div className="text-sm text-gray-500">로딩 중...</div>;

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 text-red-600 text-sm rounded-lg p-3">{error}</div>
      )}

      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-500">총 {bands.length}개 밴드</span>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="text-sm px-3 py-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          + 밴드 추가
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">밴드명</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="예: Rock 밴드"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">슬러그 (URL용)</label>
            <input
              type="text"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="예: rock-band"
              required
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-50"
            >
              {creating ? "생성 중..." : "생성"}
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200"
            >
              취소
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {bands.map((band) => (
          <div key={band.id} className="bg-white rounded-lg border border-gray-200 p-4">
            {editingId === band.id ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">밴드명</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">슬러그</label>
                    <input
                      type="text"
                      value={editSlug}
                      onChange={(e) => setEditSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleUpdate(band.id)}
                    className="px-3 py-1.5 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600"
                  >
                    저장
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200"
                  >
                    취소
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">{band.name}</span>
                    <span className="text-xs text-gray-400 font-mono">{band.slug}</span>
                  </div>
                  <div className="flex gap-3 mt-1 text-xs text-gray-500">
                    <span>멤버 {band.memberCount}명</span>
                    <span>곡 {band.songCount}개</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => handleEnter(band.id)}
                    className="px-2.5 py-1 text-xs text-white bg-blue-500 rounded-md hover:bg-blue-600"
                  >
                    들어가기
                  </button>
                  <button
                    onClick={() => {
                      setEditingId(band.id);
                      setEditName(band.name);
                      setEditSlug(band.slug);
                    }}
                    className="px-2.5 py-1 text-xs text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200"
                  >
                    수정
                  </button>
                  <button
                    onClick={() => handleDelete(band.id, band.name)}
                    className="px-2.5 py-1 text-xs text-red-600 bg-red-50 rounded-md hover:bg-red-100"
                  >
                    삭제
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
