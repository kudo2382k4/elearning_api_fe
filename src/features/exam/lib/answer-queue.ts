import { del, get, set } from "idb-keyval";
import type { SaveAnswerItem } from "../types";

const keyOf = (attemptId: number, partNo: number) => `hsa-exam-draft:${attemptId}:${partNo}`;

export async function loadPendingAnswers(
  attemptId: number,
  partNo: number,
): Promise<Record<number, SaveAnswerItem> | null> {
  try {
    const data = await get<Record<number, SaveAnswerItem>>(keyOf(attemptId, partNo));
    return data ?? null;
  } catch {
    return null;
  }
}

export async function savePendingAnswers(
  attemptId: number,
  partNo: number,
  items: Record<number, SaveAnswerItem>,
): Promise<void> {
  try {
    if (Object.keys(items).length === 0) {
      await del(keyOf(attemptId, partNo));
    } else {
      await set(keyOf(attemptId, partNo), items);
    }
  } catch {
    // Bo qua trong moi truong khong ho tro IndexedDB (vd test)
  }
}

export async function clearPendingAnswers(attemptId: number, partNo: number): Promise<void> {
  try {
    await del(keyOf(attemptId, partNo));
  } catch {
    // Bo qua
  }
}
