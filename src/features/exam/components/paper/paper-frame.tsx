import { cn } from "@/lib/utils/cn";

/** Font co chan dung chung voi phong thi (Georgia / Times New Roman). */
export const SERIF = "font-[Georgia,'Times_New_Roman',Times,serif]";

/** Nen xam + khung giay trang vien mong, giong phong thi; khi in chi con noi dung. */
export function PaperFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <main className="min-h-dvh bg-[#e9ecef] p-2 sm:p-6 print:bg-white print:p-0">
      <div
        className={cn(
          "min-h-[calc(100dvh-3rem)] border border-[#c8cdd3] bg-white print:min-h-0 print:border-0",
          className,
        )}
      >
        {children}
      </div>
    </main>
  );
}
