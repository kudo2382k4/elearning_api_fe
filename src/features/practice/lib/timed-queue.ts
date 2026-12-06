import { del, get, set } from "idb-keyval";
import type { AnswerItem } from "../types";

/** Hang doi dap an chua luu duoc cua che do Tinh gio (IndexedDB) — khong mat khi rot mang / tai lai trang. */
const keyOf = (practiceId: number) => `hsa-practice-pending:${practiceId}`;

export async function loadPending(practiceId: number): Promise<Record<number, AnswerItem>> {
  try {
    return (await get<Record<number, AnswerItem>>(keyOf(practiceId))) ?? {};
  } catch {
    return {};
  }
}

export async function savePending(practiceId: number, items: Record<number, AnswerItem>) {
  try {
    if (Object.keys(items).length === 0) await del(keyOf(practiceId));
    else await set(keyOf(practiceId), items);
  } catch {
    // moi truong khong co IndexedDB (test)
  }
}
