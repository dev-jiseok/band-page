import { getIronSession, IronSession } from "iron-session";
import { cookies } from "next/headers";

export interface SessionData {
  userId?: number;
  username?: string;
  name?: string;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  bandId?: number;
  bandSlug?: string;
  bandName?: string;
}

const SESSION_OPTIONS = {
  password:
    process.env.SESSION_SECRET ||
    "band-vote-secret-key-change-in-production-32chars!!",
  cookieName: "band-session",
  cookieOptions: {
    httpOnly: true,
    secure: false,
    sameSite: "lax" as const,
    maxAge: 60 * 60 * 24 * 30,
  },
};

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, SESSION_OPTIONS);

  if (session.userId && !session.bandId) {
    const { getDb } = await import("@/lib/db");
    const db = getDb();
    const user = db.prepare("SELECT bandId FROM users WHERE id = ?").get(session.userId) as { bandId: number | null } | undefined;
    if (user?.bandId) {
      const band = db.prepare("SELECT id, slug, name FROM bands WHERE id = ?").get(user.bandId) as { id: number; slug: string; name: string } | undefined;
      if (band) {
        session.bandId = band.id;
        session.bandSlug = band.slug;
        session.bandName = band.name;
      }
    }
  }

  return session;
}

export async function requireAuth(): Promise<
  | { ok: true; userId: number; username: string; name: string; isAdmin: boolean; isSuperAdmin: boolean; bandId: number; bandSlug: string; bandName: string }
  | { ok: false }
> {
  const session = await getSession();
  if (!session.userId || !session.bandId) {
    return { ok: false };
  }

  return {
    ok: true,
    userId: session.userId,
    username: session.username!,
    name: session.name!,
    isAdmin: session.isAdmin || false,
    isSuperAdmin: session.isSuperAdmin || false,
    bandId: session.bandId,
    bandSlug: session.bandSlug || "",
    bandName: session.bandName || "",
  };
}
