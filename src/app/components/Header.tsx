"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";

interface HeaderProps {
  userName?: string;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  bandName?: string;
  bandId?: number;
}

interface Band {
  id: number;
  slug: string;
  name: string;
}

export default function Header({ userName, isAdmin, isSuperAdmin, bandName, bandId }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [bands, setBands] = useState<Band[]>([]);
  const [showBandMenu, setShowBandMenu] = useState(false);
  const [switching, setSwitching] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/bands").then((r) => r.json()).then(setBands);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowBandMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function switchBand(targetBandId: number) {
    if (targetBandId === bandId) {
      setShowBandMenu(false);
      return;
    }
    setSwitching(true);
    await fetch("/api/admin/switch-band", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bandId: targetBandId }),
    });
    setShowBandMenu(false);
    setSwitching(false);
    router.push("/");
    router.refresh();
  }

  const nav = [
    { href: "/", label: "곡 투표" },
    { href: "/schedule", label: "일정" },
    ...(isAdmin ? [{ href: "/logs", label: "로그" }] : []),
    ...(isSuperAdmin ? [{ href: "/admin", label: "관리" }] : []),
  ];

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
      <div className="max-w-3xl mx-auto px-4">
        <div className="h-14 flex items-center justify-between">
          <div className="flex items-center gap-1">
            {isSuperAdmin && bands.length > 1 ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setShowBandMenu(!showBandMenu)}
                  className="font-bold text-lg text-gray-900 flex items-center gap-1 hover:text-blue-600 transition-colors"
                  disabled={switching}
                >
                  🎸 {switching ? "전환 중..." : bandName || "밴드 페이지"}
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {showBandMenu && (
                  <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 py-1 min-w-[200px] z-50">
                    {bands.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => switchBand(b.id)}
                        className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 transition-colors flex items-center justify-between ${
                          b.id === bandId ? "text-blue-600 font-medium" : "text-gray-700"
                        }`}
                      >
                        {b.name}
                        {b.id === bandId && (
                          <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link href="/" className="font-bold text-lg text-gray-900">
                🎸 {bandName || "밴드 페이지"}
              </Link>
            )}
          </div>
          {userName && (
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">{userName}</span>
              <button
                onClick={handleLogout}
                className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
              >
                로그아웃
              </button>
            </div>
          )}
        </div>
        {userName && (
          <nav className="flex gap-1 -mb-px">
            {nav.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                    isActive
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
