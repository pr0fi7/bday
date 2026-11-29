import { describe, expect, it } from "vitest";
import { nextStep } from "../ui/Table";
import type { Agreement } from "../model";

describe("Deal banner (vote readiness)", () => {
  it("lights up for any valid package, even with an unlocked token left unused", () => {
    // Nightlife package: Residents oppose; only vouchers used although all four tokens are unlocked
    const nightlife: Agreement = {
      policies: { access: "lift", roof: "full", late: "nightly", students: "three", market: "monthly" },
      deals: ["vouchers"],
    };
    expect(nextStep(nightlife, true, 3, 0).ready).toBe(true);
  });
  it("suggests tokens when below 3 YES and tokens are available", () => {
    const bare: Agreement = { policies: { access: "lift", roof: "full", late: "weekends", students: "one", market: "monthly" }, deals: [] };
    const r = nextStep(bare, true, 4, 0);
    expect(r.ready).toBe(false);
    expect(r.text).toMatch(/deal tokens/);
  });
});
