import { NextResponse } from "next/server";
import os from "os";
import { backend } from "@/lib/session/server";

export const dynamic = "force-dynamic";

/** Returns LAN addresses so the host screen can show a join URL that phones on the same Wi-Fi can reach. */
export async function GET() {
  const ips: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const n of list ?? []) if (n.family === "IPv4" && !n.internal) ips.push(n.address);
  }
  return NextResponse.json({ ips, backend, llm: !!process.env.ANTHROPIC_API_KEY });
}
