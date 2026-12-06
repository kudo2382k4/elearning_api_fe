export type DiffPart = { type: "same" | "add" | "del"; text: string };

/** Tach theo tu + khoang trang de diff giu nguyen dinh dang khi ghep lai. */
const tokenize = (s: string): string[] => s.match(/\s+|[^\s]+/g) ?? [];

/**
 * Diff theo tu (LCS). Du nhanh cho noi dung cau hoi (vai tram tu); qua dai thi so theo dong.
 */
export function diffWords(oldText: string, newText: string): DiffPart[] {
  let a = tokenize(oldText);
  let b = tokenize(newText);
  if (a.length * b.length > 4_000_000) {
    a = oldText.split(/(?<=\n)/);
    b = newText.split(/(?<=\n)/);
  }
  const n = a.length;
  const m = b.length;
  const dp: Uint32Array[] = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i]![j] = a[i] === b[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
    }
  }
  const out: DiffPart[] = [];
  const push = (type: DiffPart["type"], text: string) => {
    const last = out[out.length - 1];
    if (last && last.type === type) last.text += text;
    else out.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      push("same", a[i]!);
      i++;
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) {
      push("del", a[i++]!);
    } else {
      push("add", b[j++]!);
    }
  }
  while (i < n) push("del", a[i++]!);
  while (j < m) push("add", b[j++]!);
  return out;
}
