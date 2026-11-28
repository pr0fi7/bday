import { NextResponse } from "next/server";
import { backend, getSession, normalizeSessionCode, patchSession, type SessionPatch } from "@/lib/session/server";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = normalizeSessionCode((await params).code);
  if (!code) return NextResponse.json({ error: "bad code" }, { status: 400 });
  return NextResponse.json({ backend, state: await getSession(code) });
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
  return NextResponse.json({ backend, state: await patchSession(code, body) });
}
