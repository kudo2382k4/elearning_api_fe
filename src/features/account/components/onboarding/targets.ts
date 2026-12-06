import { PART_MAX, TOTAL_MAX } from "@/config/study";

export type Parts = [math: number, literature: number, part3: number];

const clampPart = (n: number) => Math.max(0, Math.min(PART_MAX, Math.round(n)));

/**
 * Chia tong diem muc tieu cho 3 phan (moi phan <= 50): giu ti le hien tai, chua co thi chia deu.
 * Ket qua luon co tong bang `total` (da gioi han 0..150).
 */
export function distributeTotal(total: number, current: Parts): Parts {
  const target = Math.max(0, Math.min(TOTAL_MAX, Math.round(total)));
  const sum = current[0] + current[1] + current[2];
  const weights = sum > 0 ? current.map((p) => p / sum) : [1 / 3, 1 / 3, 1 / 3];
  const parts = weights.map((w) => clampPart(w * target)) as Parts;

  // Bu phan lech do lam tron / cham tran 50: cong (tru) dan vao phan con cho
  let diff = target - (parts[0] + parts[1] + parts[2]);
  for (let guard = 0; diff !== 0 && guard < 300; guard++) {
    const step = diff > 0 ? 1 : -1;
    // uu tien phan co trong so lon nhat va con cho
    const order = [0, 1, 2].sort((a, b) => weights[b] - weights[a]);
    const idx = order.find((i) => (step > 0 ? parts[i] < PART_MAX : parts[i] > 0));
    if (idx === undefined) break;
    parts[idx] += step;
    diff -= step;
  }
  return parts;
}

export const sumParts = (p: Parts) => p[0] + p[1] + p[2];
