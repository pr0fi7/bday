import { NextResponse } from "next/server";
import os from "os";
import { backend } from "@/lib/session/server";

export const dynamic = "force-dynamic";

/** Ranks an IPv4 for "can a phone on the party Wi-Fi reach it": private LAN first, Tailscale/CGNAT later. */
function rank(ip: string): number {
  if (ip.startsWith("192.168.")) return 0;
  if (ip.startsWith("10.")) return 1;
  const m = /^172\.(\d+)\./.exec(ip);
  if (m && +m[1] >= 16 && +m[1] <= 31) return 2;
  const t = /^100\.(\d+)\./.exec(ip);
  if (t && +t[1] >= 64 && +t[1] <= 127) return 5; // Tailscale / CGNAT — only reachable from the tailnet
  if (ip.startsWith("169.254.")) return 9;
  return 4;
}

/** LAN addresses (best first) so the host screen can show a join URL phones can reach. Never localhost. */
export async function GET() {
  const all: { ip: string; iface: string; kind: "lan" | "tailscale" | "other" }[] = [];
  for (const [iface, list] of Object.entries(os.networkInterfaces())) {
    for (const n of list ?? []) {
      if (n.family !== "IPv4" || n.internal) continue;
      const r = rank(n.address);
      all.push({ ip: n.address, iface, kind: r <= 2 ? "lan" : r === 5 ? "tailscale" : "other" });
    }
  }
  // docker/virtual bridges last among private ones
  const virt = (i: string) => /^(docker|br-|veth|virbr|vmnet|vboxnet|lxc)/.test(i);
  all.sort((a, b) => rank(a.ip) + (virt(a.iface) ? 3 : 0) - (rank(b.ip) + (virt(b.iface) ? 3 : 0)));
  const publicUrl = (process.env.PUBLIC_URL || process.env.NEXT_PUBLIC_PUBLIC_URL || "").replace(/\/+$/, "") || null;
  return NextResponse.json({ ips: all.map((a) => a.ip), addresses: all, publicUrl, backend, llm: !!process.env.ANTHROPIC_API_KEY });
}
