"use client";

import * as React from "react";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  GraduationCap,
  Headphones,
  Home,
  LogIn,
  Menu,
  NotebookPen,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

const NAV = [
  { href: "#trang-chu", label: "Trang chủ", icon: Home },
  { href: "#luyen-thi", label: "Luyện thi", icon: NotebookPen },
  { href: "#thong-ke", label: "Thống kê", icon: BarChart3 },
  { href: "#tai-lieu", label: "Tài liệu", icon: BookOpen },
  { href: "#ho-tro", label: "Hỗ trợ", icon: Headphones },
] as const;

/** Thanh dieu huong trang gioi thieu: muc dang xem duoc to sang theo vi tri cuon; mobile thu vao nut menu. */
export function LandingHeader() {
  const [active, setActive] = React.useState<string>("#trang-chu");
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const sections = NAV.map((n) => document.querySelector(n.href)).filter((el): el is Element => !!el);
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(`#${visible[0].target.id}`);
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: [0, 0.25, 0.5] },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-blue-100/80 bg-[#f5f8ff]/85 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center gap-4 px-4 sm:px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-2.5" aria-label="HSA Prep — trang chủ">
          <GraduationCap className="text-primary size-8" strokeWidth={2.2} aria-hidden />
          <span className="text-xl font-bold tracking-tight text-slate-900">HSA Prep</span>
        </Link>

        <nav aria-label="Điều hướng trang" className="mx-auto hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <a
                  href={href}
                  aria-current={active === href ? "location" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-4 py-2 text-[15px] font-medium transition-colors",
                    active === href ? "text-primary bg-blue-100/80" : "hover:text-primary text-slate-700",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <Link
          href="/dang-nhap"
          className="text-primary hover:bg-primary hidden items-center gap-2 rounded-full border border-blue-300 bg-white/70 px-5 py-2 text-[15px] font-semibold transition-colors hover:text-white md:ml-0 md:inline-flex"
        >
          Đăng nhập <LogIn className="size-4" aria-hidden />
        </Link>

        <button
          type="button"
          className="ml-auto rounded-lg p-2 text-slate-700 md:hidden"
          aria-expanded={open}
          aria-controls="landing-menu"
          aria-label={open ? "Đóng menu" : "Mở menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>
      {open && (
        <nav
          id="landing-menu"
          aria-label="Điều hướng trang"
          className="border-t border-blue-100 bg-white px-4 pb-4 md:hidden"
        >
          <ul className="py-2">
            {NAV.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <a
                  href={href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] font-medium text-slate-700"
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <Link
            href="/dang-nhap"
            className="bg-primary flex items-center justify-center gap-2 rounded-full py-3 font-semibold text-white"
          >
            Đăng nhập <LogIn className="size-4" aria-hidden />
          </Link>
        </nav>
      )}
    </header>
  );
}
