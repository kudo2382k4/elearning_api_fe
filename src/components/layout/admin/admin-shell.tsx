"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { ADMIN_NAV } from "@/config/nav";
import { logout } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";

/** Khung khu quan tri: sidebar toi, noi dung rong. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[232px_1fr]">
      <aside className="flex flex-col bg-slate-900 text-slate-200 md:sticky md:top-0 md:h-dvh">
        <div className="px-5 py-5">
          <span className="text-xl font-extrabold text-white">HSA Prep</span>
          <span className="ml-2 rounded bg-slate-700 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase">
            Admin
          </span>
        </div>
        <nav
          className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible"
          aria-label="Quản trị"
        >
          {ADMIN_NAV.map(({ href, label }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "shrink-0 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap",
                  active ? "bg-slate-700 text-white" : "hover:bg-slate-800 hover:text-white",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={async () => {
            await logout();
            qc.clear();
            router.replace("/dang-nhap");
          }}
          className="m-3 hidden items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-slate-800 md:flex"
        >
          <LogOut className="size-4" aria-hidden />
          Đăng xuất
        </button>
      </aside>
      <main className="min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
