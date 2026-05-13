export interface User {
  id: number;
  username: string;
  name: string;
  createdAt: string;
}

export interface Song {
  id: number;
  title: string;
  artist: string;
  session: string;
  difficulty: number;
  youtubeUrl: string | null;
  memo: string | null;
  authorId: number;
  authorName: string;
  createdAt: string;
  oCount: number;
  xCount: number;
  commentCount: number;
  myVote: "O" | "X" | null;
  roundId: number | null;
  picked: number;
}

export interface Round {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  createdBy: number;
  createdAt: string;
}

export interface Vote {
  id: number;
  value: "O" | "X";
  userId: number;
  userName: string;
  songId: number;
}

export interface Comment {
  id: number;
  body: string;
  userId: number;
  userName: string;
  songId: number;
  createdAt: string;
}

export const SESSIONS = [
  "보컬",
  "기타",
  "베이스",
  "드럼",
  "키보드",
  "그 외",
] as const;

export type Session = (typeof SESSIONS)[number];

export const SESSION_COLORS: Record<Session, string> = {
  보컬: "bg-pink-100 text-pink-700",
  기타: "bg-blue-100 text-blue-700",
  베이스: "bg-green-100 text-green-700",
  드럼: "bg-orange-100 text-orange-700",
  키보드: "bg-purple-100 text-purple-700",
  "그 외": "bg-gray-100 text-gray-700",
};
