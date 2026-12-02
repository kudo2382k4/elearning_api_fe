/** Dinh dang so lieu theo kieu Viet Nam (dau phay thap phan, mui gio Asia/Ho_Chi_Minh). */
const TZ = "Asia/Ho_Chi_Minh";

export const formatNumber = (n: number) => new Intl.NumberFormat("vi-VN").format(n);

/** rate 0..1 -> "68,4%" */
export function formatRate(rate: number | null | undefined, digits = 1): string {
  if (rate === null || rate === undefined) return "–";
  return new Intl.NumberFormat("vi-VN", {
    style: "percent",
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(rate);
}

/** mili giay -> "1:35" (phut:giay) */
export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return "–";
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: TZ }).format(
    new Date(iso),
  );

/** "2027-03-20" -> "20/03/2027" (ngay thuan, khong doi mui gio). */
export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-");
  return y && m && d ? `${d}/${m}/${y}` : isoDate;
}

/** giay -> "52 phút 10 giây" (bo phan 0). */
export function formatSecondsLong(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return "–";
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const parts = [h && `${h} giờ`, m && `${m} phút`, (r || (!h && !m)) && `${r} giây`].filter(Boolean);
  return parts.join(" ");
}

/** "12/05/2026" theo gio Viet Nam. */
export const formatDay = (iso: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date(iso));

/** "19:40" theo gio Viet Nam. */
export const formatTime = (iso: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: TZ,
  }).format(new Date(iso));

/** Diem: bo ".0" thua, dau phay thap phan ("114,5"). */
export const formatScore = (score: number | string | null | undefined) =>
  score === null || score === undefined
    ? "–"
    : new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(Number(score));

/** giay -> "168p 50s" (gon, dung cho o hep). */
export function formatSecondsCompact(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return "–";
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}p ${String(s % 60).padStart(2, "0")}s`;
}
