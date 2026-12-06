import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { cn } from "@/lib/utils/cn";

/**
 * Hien Markdown co cong thuc KaTeX ($...$, $$...$$), bang va danh sach (GFM).
 * Khong cho HTML tho (react-markdown mac dinh bo qua HTML) -> an toan voi noi dung tu CSDL.
 * inline: dung cho de bai / phuong an ngan (khong boc <p>).
 */
/**
 * Dong chi chua "$$...$$" (viet tren 1 dong) -> doi thanh khoi cong thuc (remark-math chi coi la
 * cong thuc khoi khi $$ nam tren dong rieng). Giup noi dung admin nhap kieu 1 dong van hien can giua.
 */
export function normalizeMath(src: string) {
  return src.replace(/^[ \t]*\$\$([^\n]+?)\$\$[ \t]*$/gm, (_, body: string) => `$$\n${body.trim()}\n$$`);
}

export function Markdown({
  children,
  className,
  inline = false,
}: {
  children: string;
  className?: string;
  inline?: boolean;
}) {
  return (
    <div className={cn("markdown", inline && "markdown-inline", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          a: ({ href, children: c }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {c}
            </a>
          ),
          ...(inline ? { p: ({ children: c }) => <>{c}</> } : {}),
        }}
      >
        {inline ? children : normalizeMath(children)}
      </ReactMarkdown>
    </div>
  );
}
