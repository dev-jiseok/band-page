"use client";

import { useState } from "react";
import BandManager from "./BandManager";
import UserManager from "./UserManager";

const TABS = [
  { key: "bands", label: "밴드 관리" },
  { key: "users", label: "유저 관리" },
] as const;

type Tab = (typeof TABS)[number]["key"];

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("bands");

  return (
    <div>
      <div className="flex gap-1 border-b border-gray-200 mb-6">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === t.key
                ? "border-blue-500 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "bands" && <BandManager />}
      {tab === "users" && <UserManager />}
    </div>
  );
}
