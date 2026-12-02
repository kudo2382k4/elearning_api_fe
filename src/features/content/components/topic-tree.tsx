"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Folder, FolderOpen, Search } from "lucide-react";
import { MasteryChip } from "@/features/learning/components/mastery-chip";
import type { Ability } from "@/features/learning/types";
import { cn } from "@/lib/utils/cn";
import type { TopicNode } from "../types";

/** Loc cay theo ten (giu nhanh cha cua nut khop). */
function filterTree(nodes: TopicNode[], q: string): TopicNode[] {
  if (!q) return nodes;
  const needle = q.toLocaleLowerCase("vi");
  return nodes.flatMap((n) => {
    const kids = filterTree(n.children ?? [], q);
    return n.name.toLocaleLowerCase("vi").includes(needle) || kids.length ? [{ ...n, children: kids }] : [];
  });
}

/**
 * Cay chuyen de toi da 3 tang (role="tree"): bam dong de chon + mo; ↑/↓ di chuyen, → mo / vao con,
 * ← dong / ra cha, Enter chon. Cham mau = muc nang luc cua hoc sinh o chuyen de do.
 */
export function TopicTree({
  nodes,
  selectedId,
  onSelect,
  abilities,
  expanded,
  onToggle,
}: {
  nodes: TopicNode[];
  selectedId: number | null;
  onSelect: (node: TopicNode) => void;
  abilities: Map<number, Ability>;
  expanded: Set<number>;
  onToggle: (id: number, open?: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => filterTree(nodes, query.trim()), [nodes, query]);
  const listRef = useRef<HTMLUListElement>(null);
  const isOpen = (id: number) => !!query.trim() || expanded.has(id);

  const onKeyDown = (e: React.KeyboardEvent, node: TopicNode, parentId: number | null) => {
    const items = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("[role=treeitem] > [data-row]") ?? [],
    );
    const idx = items.indexOf(e.currentTarget as HTMLElement);
    const hasKids = !!node.children?.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[idx + 1]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && hasKids) {
      e.preventDefault();
      if (!isOpen(node.id)) onToggle(node.id, true);
      else items[idx + 1]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (hasKids && isOpen(node.id)) onToggle(node.id, false);
      else if (parentId) listRef.current?.querySelector<HTMLElement>(`[data-id="${parentId}"]`)?.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(node);
    }
  };

  const render = (list: TopicNode[], depth: number, parentId: number | null): React.ReactNode =>
    list.map((n) => {
      const hasKids = !!n.children?.length;
      const open = hasKids && isOpen(n.id);
      const selected = n.id === selectedId;
      const ability = abilities.get(n.id);
      const FolderIcon = open ? FolderOpen : Folder;
      return (
        <li key={n.id} role="treeitem" aria-expanded={hasKids ? open : undefined} aria-selected={selected}>
          <div
            data-row
            data-id={n.id}
            tabIndex={selected || (!selectedId && depth === 0 && n === list[0]) ? 0 : -1}
            onClick={() => {
              onSelect(n);
              if (hasKids) onToggle(n.id, true);
            }}
            onKeyDown={(e) => onKeyDown(e, n, parentId)}
            className={cn(
              "focus-visible:ring-ring flex cursor-pointer items-center gap-3 rounded-lg py-2.5 pr-3 transition-colors outline-none focus-visible:ring-2",
              depth === 0 ? "pl-3" : depth === 1 ? "pl-8" : "pl-12",
              selected
                ? "bg-primary-soft text-primary border-primary border-l-[3px]"
                : depth === 0
                  ? "hover:bg-secondary bg-background"
                  : "hover:bg-secondary",
            )}
          >
            {depth < 2 ? (
              <FolderIcon
                className={cn("size-5 shrink-0", selected ? "text-primary" : "text-foreground/60")}
                aria-hidden
              />
            ) : (
              <span className="bg-foreground/30 ml-1.5 size-1.5 shrink-0 rounded-full" aria-hidden />
            )}
            <span
              className={cn(
                "min-w-0 flex-1",
                depth === 0
                  ? "text-base font-semibold"
                  : depth === 1
                    ? "text-[15px] font-medium"
                    : "text-[15px]",
                selected && "font-semibold",
              )}
            >
              {n.name}
            </span>
            {n.grade && (
              <span className="bg-primary-soft text-primary rounded px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap">
                Lớp {n.grade}
              </span>
            )}
            {ability && <MasteryChip level={ability.masteryLevel} className="hidden sm:inline-flex" />}
            {ability && <MasteryChip level={ability.masteryLevel} compact className="sm:hidden" />}
            {hasKids && (
              <button
                type="button"
                tabIndex={-1}
                aria-label={open ? `Thu gọn ${n.name}` : `Mở ${n.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggle(n.id);
                }}
                className="text-foreground/60 hover:bg-secondary -mr-1 rounded p-1"
              >
                {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
              </button>
            )}
          </div>
          {open && (
            <ul role="group" className="mt-1 space-y-1">
              {render(n.children, depth + 1, n.id)}
            </ul>
          )}
        </li>
      );
    });

  return (
    <div>
      <label className="relative block">
        <span className="sr-only">Tìm chuyên đề</span>
        <Search
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm kiếm chuyên đề…"
          className="bg-background focus-visible:ring-ring h-10 w-full rounded-lg border pr-3 pl-9 text-sm focus-visible:ring-2 focus-visible:outline-none"
        />
      </label>
      {shown.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">Không tìm thấy chuyên đề phù hợp.</p>
      ) : (
        <ul ref={listRef} role="tree" aria-label="Cây chuyên đề" className="mt-4 space-y-1.5">
          {render(shown, 0, null)}
        </ul>
      )}
    </div>
  );
}
