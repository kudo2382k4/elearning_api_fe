import { Download, ExternalLink, Eye, FileText, Link2, PlayCircle, Type } from "lucide-react";
import { Markdown } from "@/components/common/markdown";
import { Button } from "@/components/ui/button";
import type { Material, MaterialType } from "../types";

export const MATERIAL_META: Record<MaterialType, { label: string; icon: typeof Type }> = {
  TEXT: { label: "Lý thuyết", icon: Type },
  VIDEO: { label: "Video bài giảng", icon: PlayCircle },
  PDF: { label: "Tài liệu PDF", icon: FileText },
  LINK: { label: "Link tham khảo", icon: Link2 },
};

export const materialTitle = (m: Material) => m.title?.trim() || MATERIAL_META[m.type].label;

/** Chuyen URL YouTube/Vimeo thanh URL nhung; tra null neu khong nhung duoc. */
export function embedUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const id = u.searchParams.get("v") ?? u.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === "vimeo.com") {
      const id = u.pathname.match(/\/(\d+)/)?.[1];
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    if (host === "player.vimeo.com") return raw;
    return null;
  } catch {
    return null;
  }
}

export const hostOf = (raw: string | null) => {
  try {
    return raw ? new URL(raw).hostname.replace(/^www\./, "") : "";
  } catch {
    return "";
  }
};

const fileName = (raw: string | null) => {
  try {
    return raw ? decodeURIComponent(new URL(raw).pathname.split("/").pop() || "") : "";
  } catch {
    return "";
  }
};

/** Noi dung mot hoc lieu theo loai. */
export function MaterialBody({ m }: { m: Material }) {
  if (m.type === "TEXT") {
    return m.body ? (
      <Markdown>{m.body}</Markdown>
    ) : (
      <p className="text-muted-foreground text-sm">Chưa có nội dung.</p>
    );
  }

  if (m.type === "VIDEO") {
    const src = embedUrl(m.url);
    return (
      <div className="space-y-3">
        {src ? (
          <div className="aspect-video overflow-hidden rounded-xl bg-slate-900 shadow-sm">
            <iframe
              src={src}
              title={materialTitle(m)}
              className="size-full"
              loading="lazy"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        ) : (
          m.url && <LinkCard url={m.url} title={materialTitle(m)} icon={PlayCircle} action="Mở video" />
        )}
        {m.body && <Markdown className="text-sm">{m.body}</Markdown>}
      </div>
    );
  }

  if (m.type === "PDF") {
    return (
      <div className="space-y-3">
        <div className="flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
            <FileText className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{fileName(m.url) || materialTitle(m)}</p>
            <p className="text-muted-foreground text-xs">Tài liệu PDF · {hostOf(m.url)}</p>
          </div>
          {m.url && (
            <div className="flex gap-2">
              <Button
                asChild
                variant="secondary"
                size="sm"
                className="text-primary bg-primary-soft border-transparent"
              >
                <a href={m.url} target="_blank" rel="noopener noreferrer">
                  <Eye aria-hidden /> Xem tài liệu
                </a>
              </Button>
              <Button asChild size="sm">
                <a href={m.url} download target="_blank" rel="noopener noreferrer">
                  <Download aria-hidden /> Tải về
                </a>
              </Button>
            </div>
          )}
        </div>
        {m.body && <Markdown className="text-sm">{m.body}</Markdown>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {m.url && <LinkCard url={m.url} title={materialTitle(m)} icon={ExternalLink} />}
      {m.body && <Markdown className="text-sm">{m.body}</Markdown>}
    </div>
  );
}

function LinkCard({
  url,
  title,
  icon: Icon,
  action,
}: {
  url: string;
  title: string;
  icon: typeof Type;
  action?: string;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group hover:border-primary/40 focus-visible:ring-ring flex items-center gap-4 rounded-xl border p-4 transition-colors focus-visible:ring-2 focus-visible:outline-none"
    >
      <span className="bg-primary-soft text-primary flex size-11 shrink-0 items-center justify-center rounded-lg">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="group-hover:text-primary block truncate font-semibold">{title}</span>
        <span className="text-muted-foreground block truncate font-mono text-xs">{hostOf(url)}</span>
      </span>
      <span className="text-primary flex items-center gap-1.5 text-sm font-medium">
        {action}
        <ExternalLink className="size-4" aria-hidden />
        <span className="sr-only">(mở tab mới)</span>
      </span>
    </a>
  );
}
