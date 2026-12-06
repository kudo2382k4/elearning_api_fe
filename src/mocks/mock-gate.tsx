"use client";

import { useEffect, useState } from "react";
import { worker } from "./browser";

/** Khoi dong MSW dung mot lan (StrictMode chay effect 2 lan o dev; start lan 2 se loi). */
let starting: Promise<unknown> | null = null;
const startWorker = () => (starting ??= worker.start({ onUnhandledFrame: "bypass" }));

/** Chi nap tren trinh duyet (next/dynamic ssr:false): khoi dong MSW roi moi render app. */
export default function MockGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void startWorker().then(() => setReady(true));
  }, []);
  return ready ? <>{children}</> : null;
}
