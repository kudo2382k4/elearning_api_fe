"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogOut, Monitor, Search, ShieldCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ADMIN_NAV, ADMIN_NAV_SOON } from "@/config/nav";
import { useProfile } from "@/features/account/api";
import { useActiveJobCount } from "@/features/aigen/api";
import { usePendingReviewCount } from "@/features/questionbank/api";
import { logout } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";
import { formatNumber } from "@/lib/utils/format";

/** Khung khu quan tri: sidebar 232px nen #0F172A, thanh tren co o tim nhanh (Ctrl+K), noi dung rong. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const pending = usePendingReviewCount();
  const aiActive = useActiveJobCount();
  const profile = useProfile();

  const onLogout = async () => {
    await logout();
    qc.clear();
    router.replace("/dang-nhap");
  };

  return (
    <>
      {/* Duoi 1024px: khu quan tri chi dung tren may tinh */}
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-slate-50 p-8 text-center lg:hidden">
        <Monitor className="size-10 text-slate-400" aria-hidden />
        <p className="text-lg font-semibold text-slate-900">Khu quản trị dùng trên máy tính</p>
        <p className="max-w-sm text-sm text-slate-600">
          Vui lòng mở trên màn hình rộng từ 1024px (khuyến nghị 1280px trở lên) để soạn và duyệt nội dung.
        </p>
        <button type="button" onClick={onLogout} className="text-primary mt-2 text-sm underline">
          Đăng xuất
        </button>
      </div>

      <div className="hidden min-h-dvh bg-slate-50 text-sm text-slate-900 lg:grid lg:grid-cols-[232px_1fr]">
        <aside className="sticky top-0 flex h-dvh flex-col bg-[#0F172A] text-slate-400">
          <Link href="/admin/cau-hoi" className="flex items-center gap-2.5 px-5 py-4">
            <span className="bg-primary flex size-8 items-center justify-center rounded-lg text-white">
              <ShieldCheck className="size-4.5" aria-hidden />
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-bold text-white">HSA Prep</span>
              <span className="block text-[11px] tracking-wide text-slate-400 uppercase">
                Quản trị nội dung
              </span>
            </span>
          </Link>

          <nav aria-label="Quản trị" className="flex-1 overflow-y-auto px-3 py-2">
            <p className="px-2.5 pt-2 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Soạn thảo
            </p>
            <ul className="space-y-0.5">
              {ADMIN_NAV.map(({ href, label, icon: Icon, pendingBadge, aiBadge, children }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13.5px] font-medium transition-colors",
                        active ? "bg-[#1E293B] text-white" : "hover:bg-[#1E293B]/60 hover:text-slate-200",
                      )}
                    >
                      <Icon className="size-4 shrink-0" aria-hidden />
                      <span className="flex-1">{label}</span>
                      {pendingBadge && !!pending.data && (
                        <span
                          className="rounded-full bg-[#2563EB] px-1.5 py-px text-[11px] font-semibold text-white tabular-nums"
                          title="Câu chờ duyệt"
                        >
                          {formatNumber(pending.data)}
                          <span className="sr-only"> câu chờ duyệt</span>
                        </span>
                      )}
                      {aiBadge && !!aiActive.data && (
                        <span
                          className="rounded-full bg-[#7C3AED] px-1.5 py-px text-[11px] font-semibold text-white tabular-nums"
                          title="Yêu cầu AI đang chờ / đang chạy"
                        >
                          {formatNumber(aiActive.data)}
                          <span className="sr-only"> yêu cầu AI đang xử lý</span>
                        </span>
                      )}
                    </Link>
                    {children && active && (
                      <ul className="mt-0.5 mb-1 space-y-0.5 pl-8">
                        {children.map((c) => {
                          const subActive =
                            pathname === c.href ||
                            pathname.startsWith(`${c.href}/`) ||
                            (c.href === "/admin/ai/yeu-cau" && pathname === "/admin/ai/tao");
                          return (
                            <li key={c.href}>
                              <Link
                                href={c.href}
                                aria-current={subActive ? "page" : undefined}
                                className={cn(
                                  "block rounded-md px-2.5 py-1.5 text-[13px] transition-colors",
                                  subActive ? "text-white" : "text-slate-500 hover:text-slate-200",
                                )}
                              >
                                {c.label}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>

            <p className="px-2.5 pt-5 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Hệ thống
            </p>
            <ul className="space-y-0.5">
              {ADMIN_NAV_SOON.map(({ label, icon: Icon }) => (
                <li
                  key={label}
                  className="flex cursor-not-allowed items-center gap-2.5 rounded-md px-2.5 py-2 text-[13.5px] text-slate-500"
                >
                  <Icon className="size-4 shrink-0" aria-hidden />
                  <span className="flex-1">{label}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-px text-[10px] font-semibold text-slate-400 uppercase">
                    Sắp có
                  </span>
                </li>
              ))}
            </ul>
          </nav>

          <button
            type="button"
            onClick={onLogout}
            className="m-3 flex items-center gap-2 rounded-md px-2.5 py-2 text-[13px] hover:bg-[#1E293B] hover:text-white"
          >
            <LogOut className="size-4" aria-hidden />
            Đăng xuất
          </button>
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-slate-200 bg-white/95 px-6 backdrop-blur">
            <QuickJump />
            <div className="ml-auto">
              <DropdownMenu>
                <DropdownMenuTrigger className="focus-visible:ring-primary/40 flex items-center gap-2 rounded-md px-2 py-1 hover:bg-slate-100 focus-visible:ring-2 focus-visible:outline-none">
                  <span className="flex size-8 items-center justify-center rounded-full bg-slate-800 text-[13px] font-semibold text-white">
                    {initials(profile.data?.fullName)}
                  </span>
                  <span className="text-left leading-tight">
                    <span className="block text-[13px] font-medium">{profile.data?.fullName ?? "…"}</span>
                    <span className="block text-[11px] text-slate-500">Quản trị viên</span>
                  </span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onSelect={() => router.push("/bang-dieu-khien")}>
                    Xem khu học sinh
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={onLogout}>
                    <LogOut className="size-4" aria-hidden /> Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <main className="min-w-0 flex-1 px-6 py-5 xl:px-8">{children}</main>
        </div>
      </div>
    </>
  );
}

function initials(name?: string | null) {
  if (!name) return "A";
  const parts = name.trim().split(/\s+/);
  return ((parts.length > 1 ? parts[parts.length - 2]![0] : "") + parts[parts.length - 1]![0]).toUpperCase();
}

/**
 * O tim nhanh: go so ID cau hoi (vd 128 hoac #128) roi Enter -> mo chi tiet cau. Ctrl+K de focus.
 * Backend chua co tim kiem toan van nen chi nhay theo ID.
 */
function QuickJump() {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ref.current?.focus();
        ref.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form
      role="search"
      className="relative w-80"
      onSubmit={(e) => {
        e.preventDefault();
        const id = Number(value.trim().replace(/^#/, ""));
        if (!Number.isInteger(id) || id <= 0) {
          setError(true);
          return;
        }
        setValue("");
        ref.current?.blur();
        router.push(`/admin/cau-hoi/${id}`);
      }}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-slate-400"
        aria-hidden
      />
      <input
        ref={ref}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setError(false);
        }}
        aria-label="Mở nhanh câu hỏi theo ID"
        aria-invalid={error || undefined}
        placeholder="Mở câu hỏi theo ID, vd #128"
        className="focus-visible:border-primary focus-visible:ring-primary/20 h-9 w-full rounded-md border border-slate-200 bg-slate-50 pr-14 pl-8 text-[13px] placeholder:text-slate-400 focus-visible:bg-white focus-visible:ring-2 focus-visible:outline-none aria-invalid:border-red-400"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 text-[11px] text-slate-500">
        Ctrl K
      </kbd>
    </form>
  );
}
