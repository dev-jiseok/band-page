"use client";

import { useState, useEffect, useCallback, useRef } from "react";

interface ScheduleVote {
  id: number;
  date: string;
  value: "O" | "X";
  timeSlot: string;
  userId: number;
  userName: string;
}

interface CalendarEvent {
  id: number;
  date: string;
  title: string;
  type: "rehearsal" | "memo";
  userId: number;
  userName: string;
}

interface ScheduleCalendarProps {
  currentUserId: number;
  currentUserName: string;
  isAdmin: boolean;
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const TIME_SLOTS = [
  "오전 (9-12시)",
  "오후 (12-18시)",
  "저녁 (18-21시)",
  "밤 (21시 이후)",
];

export default function ScheduleCalendar({
  currentUserId,
  currentUserName,
  isAdmin,
}: ScheduleCalendarProps) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [votes, setVotes] = useState<ScheduleVote[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventType, setNewEventType] = useState<"rehearsal" | "memo">("memo");
  const detailRef = useRef<HTMLDivElement>(null);

  const fetchData = useCallback(async () => {
    const [votesRes, eventsRes] = await Promise.all([
      fetch(`/api/schedule?year=${year}&month=${month}`),
      fetch(`/api/calendar?year=${year}&month=${month}`),
    ]);
    if (votesRes.ok) {
      const data = await votesRes.json();
      setVotes(data.votes);
    }
    if (eventsRes.ok) {
      const data = await eventsRes.json();
      setEvents(data.events);
    }
  }, [year, month]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (selectedDate && detailRef.current) {
      setTimeout(() => {
        detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 50);
    }
  }, [selectedDate]);

  function getDaysInMonth(y: number, m: number) {
    return new Date(y, m, 0).getDate();
  }

  function getFirstDayOfWeek(y: number, m: number) {
    return new Date(y, m - 1, 1).getDay();
  }

  function formatDate(day: number) {
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function getVotesForDate(dateStr: string) {
    return votes.filter((v) => v.date === dateStr);
  }

  function getEventsForDate(dateStr: string) {
    return events.filter((e) => e.date === dateStr);
  }

  function getMyVote(dateStr: string) {
    return votes.find((v) => v.date === dateStr && v.userId === currentUserId) || null;
  }

  function hasRehearsal(dateStr: string) {
    return events.some((e) => e.date === dateStr && e.type === "rehearsal");
  }

  async function handleVote(dateStr: string, value: "O" | "X", timeSlot: string) {
    if (loading) return;
    const prevVotes = votes;
    const myExisting = getMyVote(dateStr);

    if (myExisting && myExisting.value === value) {
      setVotes((prev) => prev.filter((v) => !(v.date === dateStr && v.userId === currentUserId)));
    } else {
      setVotes((prev) => {
        const filtered = prev.filter((v) => !(v.date === dateStr && v.userId === currentUserId));
        return [...filtered, {
          id: Date.now(), date: dateStr, value,
          timeSlot: value === "O" ? timeSlot : "",
          userId: currentUserId, userName: currentUserName,
        }];
      });
    }

    setLoading(true);
    try {
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: dateStr, value, timeSlot: value === "O" ? timeSlot : "" }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setVotes(prevVotes);
    } finally {
      setLoading(false);
    }
  }

  async function handleTimeSlotToggle(dateStr: string, slot: string) {
    const myVote = getMyVote(dateStr);
    if (!myVote) return;
    const current = myVote.timeSlot ? myVote.timeSlot.split(",") : [];
    const updated = current.includes(slot) ? current.filter((s) => s !== slot) : [...current, slot];
    const newTimeSlot = updated.join(",");

    const prevVotes = votes;
    setVotes((prev) =>
      prev.map((v) =>
        v.date === dateStr && v.userId === currentUserId ? { ...v, timeSlot: newTimeSlot } : v
      )
    );

    try {
      const res = await fetch("/api/schedule", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: dateStr, timeSlot: newTimeSlot }),
      });
      if (!res.ok) throw new Error();
    } catch {
      setVotes(prevVotes);
    }
  }

  async function handleAddEvent() {
    if (!selectedDate || !newEventTitle.trim()) return;

    const prevEvents = events;
    const optimistic: CalendarEvent = {
      id: Date.now(),
      date: selectedDate,
      title: newEventTitle.trim(),
      type: newEventType,
      userId: currentUserId,
      userName: currentUserName,
    };
    setEvents((prev) => [...prev, optimistic]);
    setNewEventTitle("");
    setShowAddEvent(false);

    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: selectedDate, title: newEventTitle.trim(), type: newEventType }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setEvents((prev) => prev.map((e) => (e.id === optimistic.id ? data.event : e)));
    } catch {
      setEvents(prevEvents);
    }
  }

  async function handleDeleteEvent(eventId: number) {
    if (!confirm("이 일정을 삭제하시겠습니까?")) return;
    const prevEvents = events;
    setEvents((prev) => prev.filter((e) => e.id !== eventId));

    try {
      const res = await fetch(`/api/calendar/${eventId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
    } catch {
      setEvents(prevEvents);
    }
  }

  function prevMonth() {
    if (month === 1) { setYear(year - 1); setMonth(12); } else { setMonth(month - 1); }
    setSelectedDate(null);
    setShowAddEvent(false);
  }

  function nextMonth() {
    if (month === 12) { setYear(year + 1); setMonth(1); } else { setMonth(month + 1); }
    setSelectedDate(null);
    setShowAddEvent(false);
  }

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month);
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const allDates: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) allDates.push(null);
  for (let d = 1; d <= daysInMonth; d++) allDates.push(d);

  const selectedVotes = selectedDate ? getVotesForDate(selectedDate) : [];
  const selectedO = selectedVotes.filter((v) => v.value === "O");
  const selectedX = selectedVotes.filter((v) => v.value === "X");
  const myVoteForSelected = selectedDate ? getMyVote(selectedDate) : null;
  const selectedEvents = selectedDate ? getEventsForDate(selectedDate) : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <button onClick={prevMonth} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors text-gray-500 text-xl">‹</button>
        <h2 className="text-lg font-bold text-gray-900">{year}년 {month}월</h2>
        <button onClick={nextMonth} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors text-gray-500 text-xl">›</button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="grid grid-cols-7 border-b border-gray-100">
          {WEEKDAYS.map((day, i) => (
            <div key={day} className={`py-2.5 text-center text-xs font-semibold ${i === 0 ? "text-red-400" : i === 6 ? "text-blue-400" : "text-gray-400"}`}>
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {allDates.map((day, idx) => {
            if (day === null) {
              return <div key={`empty-${idx}`} className="aspect-square border-b border-r border-gray-50" />;
            }

            const dateStr = formatDate(day);
            const dayVotes = getVotesForDate(dateStr);
            const dayEvents = getEventsForDate(dateStr);
            const oCount = dayVotes.filter((v) => v.value === "O").length;
            const xCount = dayVotes.filter((v) => v.value === "X").length;
            const myVote = getMyVote(dateStr);
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;
            const isPast = dateStr < todayStr;
            const dayOfWeek = (firstDay + day - 1) % 7;
            const isRehearsal = hasRehearsal(dateStr);
            const hasMemo = dayEvents.some((e) => e.type === "memo");

            return (
              <button
                key={dateStr}
                onClick={() => {
                  setSelectedDate(isSelected ? null : dateStr);
                  setShowAddEvent(false);
                }}
                className={`
                  aspect-square p-0.5 sm:p-1 border-b border-r border-gray-50 flex flex-col items-center justify-start gap-0 transition-all relative overflow-hidden
                  ${isPast ? "opacity-40 cursor-default" : "hover:bg-blue-50 cursor-pointer"}
                  ${isSelected ? "bg-blue-50 ring-2 ring-blue-400 ring-inset" : ""}
                  ${isRehearsal && !isPast ? "bg-amber-50" : ""}
                `}
              >
                <span className={`
                  text-xs sm:text-sm font-medium w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-full shrink-0
                  ${isToday ? "bg-blue-500 text-white" : ""}
                  ${!isToday && dayOfWeek === 0 ? "text-red-400" : ""}
                  ${!isToday && dayOfWeek === 6 ? "text-blue-400" : ""}
                  ${!isToday && dayOfWeek !== 0 && dayOfWeek !== 6 ? "text-gray-700" : ""}
                `}>
                  {day}
                </span>

                {isRehearsal && !isPast && (
                  <span className="text-[8px] sm:text-[9px] font-bold text-amber-600 bg-amber-200 rounded px-0.5 leading-tight truncate max-w-full">
                    합주
                  </span>
                )}

                {!isPast && (oCount > 0 || xCount > 0) && (
                  <div className="flex items-center gap-0.5">
                    {oCount > 0 && (
                      <span className="flex items-center gap-0.5">
                        <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 inline-block" />
                        <span className="text-[9px] sm:text-[10px] font-bold text-emerald-500">{oCount}</span>
                      </span>
                    )}
                    {xCount > 0 && (
                      <span className="flex items-center gap-0.5">
                        <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-red-400 inline-block" />
                        <span className="text-[9px] sm:text-[10px] font-bold text-red-400">{xCount}</span>
                      </span>
                    )}
                  </div>
                )}

                {hasMemo && !isRehearsal && !isPast && (
                  <span className="w-1 h-1 rounded-full bg-blue-400 absolute bottom-0.5" />
                )}

              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-center gap-4 text-xs text-gray-400 flex-wrap">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> 가능
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-red-400 inline-block" /> 어려움
        </span>
        <span className="flex items-center gap-1">
          <span className="text-[9px] font-bold text-amber-600 bg-amber-200 rounded px-1">합주</span> 합주일
        </span>
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block" /> 메모
        </span>
      </div>

      {selectedDate && (
        <div ref={detailRef} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900 text-lg">
                {parseInt(selectedDate.split("-")[1])}월 {parseInt(selectedDate.split("-")[2])}일
                <span className="text-gray-400 font-normal text-base ml-2">
                  ({WEEKDAYS[new Date(selectedDate).getDay()]}요일)
                </span>
              </h3>
              <button
                onClick={() => { setShowAddEvent(!showAddEvent); setNewEventTitle(""); }}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-blue-500 text-white hover:bg-blue-600 transition-colors text-lg leading-none"
              >
                +
              </button>
            </div>

            {showAddEvent && (
              <div className="bg-gray-50 rounded-lg p-3 space-y-3">
                <div className="flex gap-2">
                  <button
                    onClick={() => setNewEventType("rehearsal")}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      newEventType === "rehearsal"
                        ? "bg-amber-500 text-white border-amber-500"
                        : "bg-white text-gray-600 border-gray-200"
                    }`}
                  >
                    🎸 합주일
                  </button>
                  <button
                    onClick={() => setNewEventType("memo")}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      newEventType === "memo"
                        ? "bg-blue-500 text-white border-blue-500"
                        : "bg-white text-gray-600 border-gray-200"
                    }`}
                  >
                    📝 메모
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newEventTitle}
                    onChange={(e) => setNewEventTitle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleAddEvent(); }}
                    placeholder={newEventType === "rehearsal" ? "예: 합주 14시 합주실" : "메모 내용..."}
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    autoFocus
                  />
                  <button
                    onClick={handleAddEvent}
                    disabled={!newEventTitle.trim()}
                    className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    등록
                  </button>
                </div>
              </div>
            )}

            {selectedEvents.length > 0 && (
              <div className="space-y-2">
                {selectedEvents.map((event) => (
                  <div
                    key={event.id}
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 ${
                      event.type === "rehearsal"
                        ? "bg-amber-50 border border-amber-200"
                        : "bg-blue-50 border border-blue-100"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm">
                        {event.type === "rehearsal" ? "🎸" : "📝"}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm font-medium truncate ${
                          event.type === "rehearsal" ? "text-amber-800" : "text-blue-800"
                        }`}>
                          {event.title}
                        </p>
                        <p className="text-[11px] text-gray-400">{event.userName}</p>
                      </div>
                    </div>
                    {(event.userId === currentUserId || isAdmin) && (
                      <button
                        onClick={() => handleDeleteEvent(event.id)}
                        className="text-xs text-gray-400 hover:text-red-500 transition-colors shrink-0 ml-2"
                      >
                        삭제
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {selectedDate >= todayStr && (
              <>
                <div className="border-t border-gray-100 pt-4">
                  <p className="text-sm font-semibold text-gray-700 mb-3">참석 투표</p>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleVote(selectedDate, "O", myVoteForSelected?.timeSlot || "")}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all ${
                        myVoteForSelected?.value === "O"
                          ? "bg-emerald-500 text-white shadow-md scale-105"
                          : "bg-gray-100 text-gray-600 hover:bg-emerald-50 hover:text-emerald-600"
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full border-2 border-current inline-block" />
                      가능 ({selectedO.length})
                    </button>
                    <button
                      onClick={() => handleVote(selectedDate, "X", "")}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all ${
                        myVoteForSelected?.value === "X"
                          ? "bg-red-500 text-white shadow-md scale-105"
                          : "bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-600"
                      }`}
                    >
                      ✕ 어려움 ({selectedX.length})
                    </button>
                  </div>
                </div>

                {myVoteForSelected?.value === "O" && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">가능한 시간대 (복수 선택)</p>
                    <div className="flex flex-wrap gap-2">
                      {TIME_SLOTS.map((slot) => {
                        const selectedSlots = myVoteForSelected.timeSlot ? myVoteForSelected.timeSlot.split(",") : [];
                        const isActive = selectedSlots.includes(slot);
                        return (
                          <button
                            key={slot}
                            onClick={() => handleTimeSlotToggle(selectedDate, slot)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                              isActive
                                ? "bg-emerald-500 text-white border-emerald-500"
                                : "bg-white text-gray-600 border-gray-200 hover:border-emerald-300"
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-emerald-50/50 rounded-lg p-3">
                    <div className="flex items-center gap-1.5 mb-2.5">
                      <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" />
                      <span className="text-emerald-700 font-semibold text-sm">가능 ({selectedO.length})</span>
                    </div>
                    {selectedO.length > 0 ? (
                      <div className="space-y-1.5">
                        {selectedO.map((v) => (
                          <div key={v.id} className="flex items-start justify-between gap-2">
                            <span className="text-sm font-medium text-gray-700 shrink-0">{v.userName}</span>
                            {v.timeSlot && (
                              <div className="flex flex-wrap gap-1 justify-end">
                                {v.timeSlot.split(",").map((slot) => (
                                  <span key={slot} className="text-[11px] text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded">{slot}</span>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400">아직 없음</p>
                    )}
                  </div>
                  <div className="bg-red-50/50 rounded-lg p-3">
                    <div className="flex items-center gap-1.5 mb-2.5">
                      <span className="w-3 h-3 rounded-full bg-red-400 inline-block" />
                      <span className="text-red-700 font-semibold text-sm">어려움 ({selectedX.length})</span>
                    </div>
                    {selectedX.length > 0 ? (
                      <div className="space-y-1.5">
                        {selectedX.map((v) => (
                          <span key={v.id} className="block text-sm font-medium text-gray-700">{v.userName}</span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-400">아직 없음</p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
