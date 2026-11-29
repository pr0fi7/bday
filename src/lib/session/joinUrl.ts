"use client";
import { useCallback, useEffect, useState } from "react";

/**
 * Picks the base URL that phones should open. Never localhost.
 * Order: organizer's saved choice → PUBLIC_URL (tunnel / hosted) → private LAN IP (192.168 / 10 / 172.16-31)
 * → the address the host page was opened with (if not localhost) → anything else (e.g. Tailscale 100.x).
 */
const KEY = "wmm:joinBase";

export interface JoinCandidate {
  url: string;
  label: string;
}

export function isLocalhostUrl(u: string) {
  try {
    const h = new URL(u).hostname;
    return h === "localhost" || h === "0.0.0.0" || h === "::1" || h === "[::1]" || h.startsWith("127.");
  } catch {
    return true;
  }
}
export function normalizeBase(u: string): string | null {
  let s = u.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = `http://${s}`;
  try {
    const url = new URL(s);
    const out = `${url.protocol}//${url.host}${url.pathname.replace(/\/+$/, "")}`;
    return isLocalhostUrl(out) ? null : out;
  } catch {
    return null;
  }
}

export function useJoinBase() {
  const [candidates, setCandidates] = useState<JoinCandidate[]>([]);
  const [override, setOverride] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      setOverride(localStorage.getItem(KEY));
    } catch {}
    let alive = true;
    (async () => {
      const loc = window.location;
      const port = loc.port ? `:${loc.port}` : "";
      const out: JoinCandidate[] = [];
      try {
        const info = (await (await fetch("/api/info", { cache: "no-store" })).json()) as {
          publicUrl?: string | null;
          addresses?: { ip: string; iface: string; kind: string }[];
          ips?: string[];
        };
        if (info.publicUrl) out.push({ url: info.publicUrl, label: "PUBLIC_URL" });
        const addrs = info.addresses ?? (info.ips ?? []).map((ip) => ({ ip, iface: "", kind: "lan" }));
        const lan = addrs.filter((a) => a.kind === "lan");
        const rest = addrs.filter((a) => a.kind !== "lan");
        lan.forEach((a) => out.push({ url: `${loc.protocol}//${a.ip}${port}`, label: `Wi-Fi / LAN${a.iface ? ` (${a.iface})` : ""}` }));
        if (!isLocalhostUrl(loc.origin) && !out.some((c) => c.url === loc.origin)) out.push({ url: loc.origin, label: "this page's address" });
        rest.forEach((a) =>
          out.push({ url: `${loc.protocol}//${a.ip}${port}`, label: a.kind === "tailscale" ? `Tailscale (${a.iface || "100.x"}) — tailnet only` : `other (${a.iface})` }),
        );
      } catch {
        if (!isLocalhostUrl(loc.origin)) out.push({ url: loc.origin, label: "this page's address" });
      }
      if (alive) {
        setCandidates(out);
        setLoaded(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const choose = useCallback((u: string | null) => {
    const n = u ? normalizeBase(u) : null;
    try {
      if (n) localStorage.setItem(KEY, n);
      else localStorage.removeItem(KEY);
    } catch {}
    setOverride(n);
    return n;
  }, []);

  const safeOverride = override && !isLocalhostUrl(override) ? override : null;
  const base = safeOverride ?? candidates[0]?.url ?? null;
  return { base, candidates, override: safeOverride, choose, loaded };
}
