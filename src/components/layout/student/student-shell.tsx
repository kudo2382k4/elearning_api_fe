"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { GraduationCap, LogOut, NotebookPen, UserRound } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { STUDENT_NAV } from "@/config/nav";
import { useProfile } from "@/features/account/api";
import { ResumeExamBanner } from "@/features/exam/components/resume-exam-banner";
import { logout } from "@/lib/auth/session";
import { cn } from "@/lib/utils/cn";

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function Brand() {
  return (
    <Link href="/bang-dieu-khien" className="flex items-center gap-3">
      <span className="bg-primary flex size-11 shrink-0 items-center justify-center rounded-xl text-white">
        <GraduationCap className="size-6" aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="text-primary block text-[17px] font-bold">HSA Prep</span>
        <span className="text-muted-foreground block text-[13px]">Academic Learning</span>
      </span>
    </Link>
  );
}

function Avatar({ name, className }: { name?: string; className?: string }) {
  return (
    <span
      className={cn(
        "bg-primary flex size-10 shrink-0 items-center justify-center rounded-full font-semibold text-white",
        className,
      )}
      aria-hidden
    >
      {name?.trim().charAt(0).toUpperCase() ?? "·"}
    </span>
  );
}

/**
 * Khung khu hoc sinh (dac ta Phan B): sidebar 248px tu 1024px; duoi 1024px co thanh tren
 * (logo + menu avatar) va thanh dieu huong duoi 5 muc. Dai cam "bai thi do" tren cung.
 */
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
    <div className="min-h-dvh lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="bg-card sticky top-0 hidden h-dvh flex-col border-r lg:flex">
        <div className="px-5 pt-5 pb-6">
          <Brand />
          <span className="bg-primary-soft text-primary mt-3 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold">
            Luyện thi ĐGNL
          </span>
        </div>
        <nav className="flex-1 space-y-1 px-3" aria-label="Điều hướng chính">
          {STUDENT_NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3.5 rounded-xl px-4 py-3 text-[15px] transition-colors",
                  active
                    ? "bg-primary-soft text-primary font-semibold"
                    : "text-foreground/80 hover:bg-secondary hover:text-foreground font-medium",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3">
          <div className="flex items-center gap-3 rounded-xl border p-3 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
            <Avatar name={profile?.fullName} />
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

      <div className="flex min-h-dvh min-w-0 flex-col pb-20 lg:pb-0">
        <ResumeExamBanner />
        <header className="bg-card sticky top-0 z-30 flex items-center justify-between border-b px-4 py-2.5 lg:hidden">
          <Brand />
          <DropdownMenu>
            <DropdownMenuTrigger
              className="focus-visible:ring-ring rounded-full focus-visible:ring-2 focus-visible:outline-none"
              aria-label="Tài khoản"
            >
              <Avatar name={profile?.fullName} className="size-9" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                <span className="block font-semibold">{profile?.fullName}</span>
                <span className="text-muted-foreground block text-xs">{profile?.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => router.push("/so-tay-cau-sai")}>
                <NotebookPen /> Sổ câu sai
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => router.push("/ho-so")}>
                <UserRound /> Hồ sơ
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={signOut} className="text-destructive">
                <LogOut /> Đăng xuất
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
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
