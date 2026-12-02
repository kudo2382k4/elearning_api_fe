"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { STUDENT_NAV } from "@/config/nav";
import { useProfile } from "@/features/account/api";
import { logout } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** Khung khu hoc sinh: sidebar tren desktop, thanh dieu huong duoi tren mobile. */
export function StudentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const { data: profile } = useProfile();

  const signOut = async () => {
    await logout();
    qc.clear();
    router.replace("/dang-nhap");
  };

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="bg-card sticky top-0 hidden h-dvh flex-col border-r lg:flex">
        <Link href="/bang-dieu-khien" className="px-6 py-6">
          <span className="text-primary text-2xl font-extrabold tracking-tight">HSA Prep</span>
        </Link>
        <nav className="flex-1 space-y-1 px-3" aria-label="Điều hướng chính">
          {STUDENT_NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors",
                  active
                    ? "bg-primary-soft text-primary"
                    : "text-foreground/75 hover:bg-secondary hover:text-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t p-4">
          <div className="flex items-center gap-3">
            <span className="bg-primary-soft text-primary flex size-10 shrink-0 items-center justify-center rounded-full font-semibold">
              {profile?.fullName?.trim().charAt(0).toUpperCase() ?? "·"}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{profile?.fullName ?? "…"}</p>
              <p className="text-muted-foreground truncate text-xs">{profile?.email}</p>
            </div>
            <button
              type="button"
              onClick={signOut}
              className="text-muted-foreground hover:bg-secondary hover:text-foreground rounded-md p-2"
              aria-label="Đăng xuất"
              title="Đăng xuất"
            >
              <LogOut className="size-5" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col pb-20 lg:pb-0">
        <header className="bg-card sticky top-0 z-30 flex items-center justify-between border-b px-4 py-3 lg:hidden">
          <span className="text-primary text-xl font-extrabold">HSA Prep</span>
          <button
            type="button"
            onClick={signOut}
            className="text-muted-foreground hover:bg-secondary rounded-md p-2"
            aria-label="Đăng xuất"
          >
            <LogOut className="size-5" />
          </button>
        </header>
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>

      <nav
        className="bg-card fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Điều hướng nhanh"
      >
        {STUDENT_NAV.filter((n) => n.mobile).map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 py-2 text-[11px] font-medium",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
