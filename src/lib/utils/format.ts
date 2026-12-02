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
