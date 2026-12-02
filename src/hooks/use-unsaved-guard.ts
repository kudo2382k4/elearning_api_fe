"use client";

import { useEffect } from "react";

const MESSAGE = "Bạn có thay đổi chưa lưu. Rời trang sẽ mất các thay đổi này?";

/**
 * Chan roi trang khi con thay doi chua luu: dong tab / tai lai (beforeunload) va bam lien ket noi bo
 * (App Router chua co API chan dieu huong -> bat su kien click o pha capture, hoi xac nhan).
 */
export function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = MESSAGE;
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      if (!window.confirm(MESSAGE)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}

/** Hoi truoc khi dieu huong bang code (nut Huy...). */
export const confirmLeave = (dirty: boolean) => !dirty || window.confirm(MESSAGE);
