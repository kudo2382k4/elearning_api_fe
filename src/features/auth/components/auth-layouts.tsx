import { cn } from "@/lib/utils/cn";
import { StudyIllustration } from "./illustration";

/** Khung 2 cot (dang nhap / dang ky): form mot ben, panel minh hoa ben kia (an tren mobile). */
export function AuthSplitLayout({
  children,
  panelTitle,
  panelText,
  panelSide = "right",
}: {
  children: React.ReactNode;
  panelTitle: React.ReactNode;
  panelText: React.ReactNode;
  panelSide?: "left" | "right";
}) {
  const panel = (
    <aside
      className="relative hidden flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#eef2ff] via-[#f1f5ff] to-[#e3faf2] p-10 lg:flex"
      aria-hidden="true"
    >
      <div className="absolute -top-24 -right-24 size-72 rounded-full bg-[#c7d6fb]/60 blur-3xl" />
      <div className="absolute -bottom-24 -left-24 size-72 rounded-full bg-[#bff3df]/60 blur-3xl" />
      <div className="relative w-full max-w-[420px]">
        <div className="rounded-3xl bg-white/70 p-3 shadow-[0_10px_40px_-12px_rgba(6,71,196,0.25)]">
          <StudyIllustration className="h-auto w-full" />
        </div>
        <h2 className="text-primary mt-8 text-center text-[28px] font-bold tracking-tight">{panelTitle}</h2>
        <p className="text-foreground/75 mx-auto mt-3 max-w-[380px] text-center text-lg leading-relaxed">
          {panelText}
        </p>
      </div>
    </aside>
  );

  return (
    <main className="flex min-h-dvh items-center justify-center p-4 sm:p-8 lg:p-12">
      <div className="bg-card grid w-full max-w-[1200px] overflow-hidden rounded-2xl border shadow-[0_8px_40px_-16px_rgba(15,23,42,0.15)] lg:min-h-[720px] lg:grid-cols-2">
        {panelSide === "left" && panel}
        <section className="flex flex-col justify-center px-5 py-10 sm:px-12 lg:px-[min(7vw,96px)]">
          {children}
        </section>
        {panelSide === "right" && panel}
      </div>
    </main>
  );
}

/** Khung the o giua man (xac thuc email, quen / dat lai mat khau). */
export function AuthCardLayout({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div
        className={cn(
          "bg-card w-full max-w-[560px] rounded-2xl border px-5 py-10 shadow-[0_8px_40px_-16px_rgba(15,23,42,0.15)] sm:px-14",
          className,
        )}
      >
        {children}
      </div>
    </main>
  );
}

/** Icon tron nen xanh nhat o dau the. */
export function AuthIcon({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-primary-soft text-primary mx-auto flex size-20 items-center justify-center rounded-full [&_svg]:size-9">
      {children}
    </div>
  );
}
