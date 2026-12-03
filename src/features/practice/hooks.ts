"use client";

import * as React from "react";

/**
 * Dong ho dem len cho cau dang hien thi: dung khi tab an, cong don theo key (questionId).
 * base = thoi gian da dung truoc do (vd tu may chu khi tai lai trang). Tra ve ms hien tai + ham doc ms.
 */
export function useQuestionTimer(key: number | null, base = 0, running = true) {
  const acc = React.useRef(new Map<number, number>());
  const startedAt = React.useRef<number | null>(null);
  const [ms, setMs] = React.useState(base);

  const read = React.useCallback(
    (k: number | null = key) => {
      if (k == null) return 0;
      const done = acc.current.get(k) ?? 0;
      return done + (k === key && startedAt.current != null ? Date.now() - startedAt.current : 0);
    },
    [key],
  );

  React.useEffect(() => {
    if (key == null) return;
    if (!acc.current.has(key)) acc.current.set(key, base);
    const start = () => {
      if (running && document.visibilityState !== "hidden" && startedAt.current == null)
        startedAt.current = Date.now();
    };
    const stop = () => {
      if (startedAt.current != null) {
        acc.current.set(key, (acc.current.get(key) ?? 0) + Date.now() - startedAt.current);
        startedAt.current = null;
      }
    };
    const onVis = () => (document.visibilityState === "hidden" ? stop() : start());
    start();
    const t0 = window.setTimeout(() => setMs(read(key)), 0);
    const id = window.setInterval(() => setMs(read(key)), 1000);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop();
      window.clearTimeout(t0);
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
    // base chi dung lan dau gap key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, running, read]);

  return { ms, read };
}

/**
 * Dong ho dem nguoc bam gio may chu: lech = serverTime - now (cap nhat moi khi co response moi).
 * Tra ve ms con lai; null khi chua tinh xong lan dau hoac khong co deadline.
 */
export function useServerCountdown(deadline: string | null, serverTime: string | null) {
  const skew = React.useRef(0);
  const [left, setLeft] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (serverTime) skew.current = Date.parse(serverTime) - Date.now();
  }, [serverTime]);
  React.useEffect(() => {
    if (!deadline) return;
    const tick = () => setLeft(Math.max(0, Date.parse(deadline) - (Date.now() + skew.current)));
    const t0 = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 500);
    return () => {
      window.clearTimeout(t0);
      window.clearInterval(id);
    };
  }, [deadline]);
  return deadline ? left : null;
}
