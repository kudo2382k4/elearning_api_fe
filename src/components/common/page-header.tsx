/** Tieu de trang: dong nho phia tren (eyebrow), tieu de, mo ta, vung phai (nut / so lieu). */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:mb-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-primary mb-2 flex items-center gap-2 text-[13px] font-semibold tracking-wider uppercase">
            <span className="bg-primary size-1.5 rounded-full" aria-hidden />
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{title}</h1>
        {description && <p className="text-foreground/75 mt-2 text-[15px] leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </div>
  );
}
