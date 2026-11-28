export function money(n: number, digits = 2): string {
  const s = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${n < 0 ? "-" : ""}$${s}`;
}
export function signedMoney(n: number): string {
  return `${n > 0 ? "+" : ""}${money(n)}`;
}
export function pct(x: number, digits = 1): string {
  return `${x > 0 ? "+" : ""}${(x * 100).toFixed(digits)}%`;
}
