import { NextResponse } from "next/server";
import { FRIEND_IDS, type FriendId } from "@/lib/game-engine/types";
import { backend, getSession, listPresence, normalizeSessionCode, patchSession, touchPresence, type SessionPatch } from "@/lib/session/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeSessionCode((await params).code);
  if (!code) return NextResponse.json({ error: "bad code" }, { status: 400 });
  const q = new URL(req.url).searchParams;
  const device = q.get("d");
  if (device) {
    const me = q.get("me");
    touchPresence(code, { device, me: FRIEND_IDS.includes(me as FriendId) ? (me as FriendId) : undefined, role: q.get("r")?.slice(0, 10) || undefined, at: 0 });
  }
  return NextResponse.json({ backend, state: await getSession(code), presence: listPresence(code) });
}

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeSessionCode((await params).code);
  if (!code) return NextResponse.json({ error: "bad code" }, { status: 400 });
  let body: SessionPatch;
  try {
    body = (await req.json()) as SessionPatch;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "bad body" }, { status: 400 });
  return NextResponse.json({ backend, state: await patchSession(code, body), presence: listPresence(code) });
}
