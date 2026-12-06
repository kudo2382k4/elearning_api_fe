/** Bo khoang trang thua + chu thuong de so khop doan trich. */
const norm = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();

/** Tim doan trich trong text trang (bo qua khac biet khoang trang / hoa thuong) -> [start, end] tren text goc. */
export function locateQuote(text: string, quote: string): [number, number] | null {
  if (!quote.trim()) return null;
  const map: number[] = [];
  let flat = "";
  let prevSpace = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (/\s/.test(c)) {
      if (prevSpace || !flat) continue;
      flat += " ";
      map.push(i);
      prevSpace = true;
    } else {
      flat += c.toLowerCase();
      map.push(i);
      prevSpace = false;
    }
  }
  const q = norm(quote);
  let at = flat.indexOf(q);
  let len = q.length;
  if (at < 0) {
    // khop mot phan: 60 ky tu dau cua doan trich
    const head = q.slice(0, 60);
    at = head.length >= 20 ? flat.indexOf(head) : -1;
    len = head.length;
  }
  if (at < 0) return null;
  return [map[at], map[Math.min(at + len - 1, map.length - 1)] + 1];
}
