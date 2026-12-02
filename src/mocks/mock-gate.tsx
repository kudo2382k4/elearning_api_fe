"use client";

import { useEffect, useState } from "react";
import { worker } from "./browser";

/** Chi nap tren trinh duyet (next/dynamic ssr:false): khoi dong MSW roi moi render app. */
export default function MockGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void worker.start({ onUnhandledFrame: "bypass" }).then(() => setReady(true));
  }, []);
  return ready ? <>{children}</> : null;
}
