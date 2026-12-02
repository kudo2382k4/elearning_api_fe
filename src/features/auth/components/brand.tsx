import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export function Brand({ className, tagline = true }: { className?: string; tagline?: boolean }) {
  return (
    <Link href="/" className={cn("inline-flex flex-col items-center gap-1.5 text-center", className)}>
      <span className="text-primary text-5xl leading-none font-extrabold tracking-tight">HSA</span>
      {tagline && <span className="text-foreground/80 text-base">Luyện thi Đánh giá năng lực</span>}
    </Link>
  );
}
