"use client";
import { useEffect, useState } from "react";

/** Height of the shell's sticky header, so mission bars can stick right below it on phones. */
export function useShellHeader(fallback = 56): number {
  const [h, setH] = useState(fallback);
  useEffect(() => {
    const el = document.querySelector("header");
    if (!el) return;
    const update = () => setH(Math.round(el.getBoundingClientRect().height));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return h;
}
