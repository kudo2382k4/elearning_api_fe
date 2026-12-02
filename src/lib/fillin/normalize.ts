/**
 * Ban TS cua FillInAnswers (backend) — CHI de xem truoc trong trinh soan; gia tri that do may chu luu.
 * "0.5", "0,5", ".5", "1/2", "2/4", "+0.50" -> "0.5"; "-3,0" -> "-3"; "2/6" -> "1/3".
 * Tra ve null neu khong phai mot so hop le.
 */
const MAX_LENGTH = 50;
const DECIMAL = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;
const INTEGER = /^[+-]?\d+$/;

export function normalizeFillIn(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const s = raw.replace(/\s+/g, "").replace(/−/g, "-");
  if (!s || s.length > 100) return null;
  const result = s.includes("/") ? fraction(s) : decimal(s);
  return result != null && result.length <= MAX_LENGTH ? result : null;
}

const abs = (n: bigint) => (n < 0n ? -n : n);
const gcd = (a: bigint, b: bigint): bigint => {
  a = abs(a);
  b = abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};

function decimal(s: string): string | null {
  if (s.includes(".") && s.includes(",")) return null; // "1.000,5" mo ho
  s = s.replace(",", ".");
  if ((s.match(/\./g) ?? []).length > 1 || !DECIMAL.test(s)) return null;
  return formatDecimal(s);
}

/** Bo dau +, so 0 thua dau/cuoi; "-0" -> "0". Lam tren chuoi de khong mat chinh xac. */
function formatDecimal(s: string): string {
  let neg = false;
  if (s[0] === "+" || s[0] === "-") {
    neg = s[0] === "-";
    s = s.slice(1);
  }
  let [int = "", frac = ""] = s.split(".");
  int = int.replace(/^0+/, "") || "0";
  frac = frac.replace(/0+$/, "");
  const body = frac ? `${int}.${frac}` : int;
  return body === "0" ? "0" : neg ? `-${body}` : body;
}

function fraction(s: string): string | null {
  const parts = s.split("/");
  if (parts.length !== 2 || !INTEGER.test(parts[0]!) || !INTEGER.test(parts[1]!)) return null;
  let num = BigInt(parts[0]!);
  let den = BigInt(parts[1]!);
  if (den === 0n) return null;
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den) || 1n;
  num /= g;
  den /= g;
  if (den === 1n) return num.toString();
  // mau chi co thua so 2 va 5 -> so thap phan huu han
  let d = den;
  let twos = 0;
  let fives = 0;
  while (d % 2n === 0n) {
    d /= 2n;
    twos++;
  }
  while (d % 5n === 0n) {
    d /= 5n;
    fives++;
  }
  if (d !== 1n) return `${num}/${den}`;
  const scale = Math.max(twos, fives);
  const scaled = (abs(num) * 10n ** BigInt(scale)) / den;
  const digits = scaled.toString().padStart(scale + 1, "0");
  const str = `${num < 0n ? "-" : ""}${digits.slice(0, -scale) || "0"}.${digits.slice(-scale)}`;
  return formatDecimal(str);
}
