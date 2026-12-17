import { toNumber } from "./util";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function parts(value: unknown): { y: number; m: number; d: number } | null {
  if (typeof value !== "string" || !value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

/** `2026-12-17` → `17-Dec-2026` (the reference's date format). */
export function formatDate(value: unknown): string {
  const p = parts(value);
  if (!p) return typeof value === "string" ? value : "";
  return `${String(p.d).padStart(2, "0")}-${MONTHS[p.m - 1]}-${p.y}`;
}

/** `2026-12-17` → `17 Dec, 2026` (top bar). */
export function formatDateLong(value: unknown): string {
  const p = parts(value);
  if (!p) return "";
  return `${String(p.d).padStart(2, "0")} ${MONTHS[p.m - 1]}, ${p.y}`;
}

export function weekdayOf(value: unknown): string {
  const p = parts(value);
  if (!p) return "";
  return WEEKDAYS[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()];
}

export function formatDateTime(value: unknown): string {
  if (typeof value !== "string" || !value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}-${MONTHS[d.getMonth()]}-${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatMoney(value: unknown, digits = 2): string {
  if (value === null || value === undefined || value === "") return "";
  return toNumber(value).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** Sum of money strings without float drift (works in whole paisa). */
export function sumMoney(values: unknown[]): number {
  return values.reduce<number>((acc, v) => acc + Math.round(toNumber(v) * 100), 0) / 100;
}

export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Whole years between a birth date and another date (default: today), as the "Age" box shows. */
export function ageOn(birth: unknown, on?: unknown): string {
  const b = parts(birth);
  const d = parts(on) ?? parts(todayIso());
  if (!b || !d) return "";
  let years = d.y - b.y;
  if (d.m < b.m || (d.m === b.m && d.d < b.d)) years--;
  return years >= 0 ? String(years) : "";
}
