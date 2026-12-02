"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { isApiError } from "@/lib/api/types";
import { env } from "@/lib/env";

// Du lieu gia (MSW) chi chay tren trinh duyet; khong dua vao bundle server
const MockGate = dynamic(() => import("@/mocks/mock-gate"), { ssr: false });

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // khong thu lai voi loi nghiep vu 4xx (vd 404 khong tim thay, 403 khong co quyen)
        retry: (count, error) =>
          !(isApiError(error) && error.status >= 400 && error.status < 500) && count < 2,
      },
    },
  });
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  const app = (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
  return env.apiMocking ? <MockGate>{app}</MockGate> : app;
}
