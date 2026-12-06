"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQueries } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  BookX,
  ChevronRight,
  ClipboardCheck,
  FolderOpen,
  Lightbulb,
  ListOrdered,
  Paperclip,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SUBJECT_CODES, SUBJECT_META, type SubjectCode } from "@/config/subjects";
import { topicPracticeHref } from "@/features/learning/api";
import { isApiError } from "@/lib/api/types";
import { contentKeys, fetchTopicTree, findPath, useLesson, useLessons } from "../api";
import { isStructured, parseSectionBody } from "../lesson-sections";
import type { LessonDetail, Material } from "../types";
import { SectionBlock, SectionHeading, SECTION_META, type SectionBlockKey } from "./lesson-sections";
import { MATERIAL_META, MaterialBody, materialTitle } from "./material-block";
import { QuickCheckButton } from "./quick-check-button";

/** Tim mon + duong di cua chuyen de trong cac cay kien thuc (cong khai, da cache) de lam breadcrumb. */
function useTopicLocation(topicId: number | undefined) {
  const trees = useQueries({
    queries: SUBJECT_CODES.map((code) => ({
      queryKey: contentKeys.tree(code),
      queryFn: () => fetchTopicTree(code),
      staleTime: 10 * 60_000,
      enabled: !!topicId,
    })),
  });
  if (!topicId) return null;
  for (let i = 0; i < trees.length; i++) {
    const path = trees[i].data ? findPath(trees[i].data!.topics, topicId) : null;
    if (path) return { subject: SUBJECT_CODES[i] as SubjectCode, path };
  }
  return null;
}

export function LessonView() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const id = Number(lessonId) || null;
  const lesson = useLesson(id);
  const siblings = useLessons(lesson.data?.topicId);
  const location = useTopicLocation(lesson.data?.topicId);

  const index = siblings.data?.findIndex((l) => l.id === id) ?? -1;
  const prev = index > 0 ? siblings.data![index - 1] : null;
  const next =
    index >= 0 && siblings.data && index < siblings.data.length - 1 ? siblings.data[index + 1] : null;

  if (lesson.isPending) {
    return (
      <div className="max-w-[760px] space-y-4" aria-busy="true">
        <Skeleton className="h-5 w-64" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-24" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (lesson.isError || !lesson.data) {
    const notFound =
      !id || (isApiError(lesson.error) && (lesson.error.status === 404 || lesson.error.code === 2006));
    return (
      <EmptyState
        icon={BookX}
        title={notFound ? "Không tìm thấy bài học" : "Không tải được bài học"}
        description={
          notFound
            ? "Bài học có thể đã bị ẩn hoặc không tồn tại."
            : isApiError(lesson.error)
              ? lesson.error.message
              : undefined
        }
        action={
          <Button asChild>
            <Link href="/kien-thuc">Về Kiến thức</Link>
          </Button>
        }
      />
    );
  }

  const l = lesson.data;
  const materials = [...l.materials].sort((a, b) => a.displayOrder - b.displayOrder);
  const subjectHref = location ? `/kien-thuc/${location.subject.toLowerCase()}` : "/kien-thuc";
  const topicHref = location ? `${subjectHref}?chuyenDe=${l.topicId}` : "/kien-thuc";
  const structured = isStructured(materials);
  const toc = structured ? structuredToc(l, materials) : null;

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,760px)_260px] xl:gap-10">
      <article className="min-w-0">
        <nav
          aria-label="Vị trí"
          className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm"
        >
          <Link href="/kien-thuc" className="hover:text-foreground">
            Kiến thức
          </Link>
          {location && (
            <>
              <ChevronRight className="size-3.5" aria-hidden />
              <Link href={subjectHref} className="hover:text-foreground">
                {SUBJECT_META[location.subject].short}
              </Link>
              {location.path.slice(0, -1).map((p) => (
                <span key={p.id} className="flex items-center gap-1.5">
                  <ChevronRight className="size-3.5" aria-hidden />
                  <Link href={`${subjectHref}?chuyenDe=${p.id}`} className="hover:text-foreground">
                    {p.name}
                  </Link>
                </span>
              ))}
            </>
          )}
          <ChevronRight className="size-3.5" aria-hidden />
          <span className="text-foreground font-medium">Bài {index >= 0 ? index + 1 : l.displayOrder}</span>
        </nav>

        <h1 className="mt-3 text-2xl leading-tight font-bold tracking-tight sm:text-[28px]">{l.title}</h1>
        <p className="text-muted-foreground mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <Link href={topicHref} className="text-primary inline-flex items-center gap-1.5 hover:underline">
            <FolderOpen className="size-4" aria-hidden />
            Chuyên đề: {l.topicName}
          </Link>
          <span aria-hidden>•</span>
          <span className="inline-flex items-center gap-1.5">
            <Paperclip className="size-4" aria-hidden />
            {materials.length} học liệu
          </span>
        </p>

        {l.summary && (
          <div className="bg-primary-soft/70 mt-6 flex gap-4 rounded-xl p-5">
            <span className="text-primary flex size-10 shrink-0 items-center justify-center rounded-lg bg-white">
              <Lightbulb className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-primary text-[13px] font-semibold tracking-wide uppercase">
                Tóm tắt bài học
              </p>
              <p className="text-foreground/85 mt-1 text-[15px] leading-relaxed">{l.summary}</p>
            </div>
          </div>
        )}

        {structured ? (
          <StructuredBody lesson={l} materials={materials} />
        ) : materials.length === 0 ? (
          <p className="text-muted-foreground mt-8 rounded-xl border border-dashed p-6 text-center text-sm">
            Bài học chưa có học liệu.
          </p>
        ) : (
          <div className="mt-10 space-y-12">
            {materials.map((m, i) => {
              const Icon = MATERIAL_META[m.type].icon;
              return (
                <section
                  key={m.id}
                  id={`hoc-lieu-${m.id}`}
                  className="scroll-mt-24"
                  aria-labelledby={`hl-${m.id}`}
                >
                  <h2 id={`hl-${m.id}`} className="mb-4 flex items-center gap-3 text-xl font-semibold">
                    <span className="bg-primary-soft text-primary flex size-7 items-center justify-center rounded-md text-sm font-bold">
                      {i + 1}
                    </span>
                    {materialTitle(m)}
                    <Icon className="text-muted-foreground size-4" aria-label={MATERIAL_META[m.type].label} />
                  </h2>
                  <MaterialBody m={m} />
                </section>
              );
            })}
          </div>
        )}

        {structured && l.quickCheckQuestionIds?.length ? (
          <QuickCheckCard lesson={l} />
        ) : (
          <Card className="mt-12 flex flex-col gap-5 bg-gradient-to-br from-emerald-50/70 to-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white">
                <ClipboardCheck className="size-6" aria-hidden />
              </span>
              <div>
                <p className="text-[13px] font-semibold tracking-wide text-emerald-700 uppercase">
                  Đánh giá nhanh mức độ tiếp thu
                </p>
                <h2 className="text-lg font-bold">Kiểm tra hiểu bài</h2>
              </div>
            </div>
            <Button asChild size="lg">
              <Link href={topicPracticeHref(l.topicId)}>Làm 10 câu luyện tập chuyên đề này</Link>
            </Button>
          </Card>
        )}

        <nav aria-label="Bài khác" className="mt-6 grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link
              href={`/kien-thuc/bai-hoc/${prev.id}`}
              className="hover:border-primary/40 bg-card flex items-center gap-3 rounded-xl border p-4 text-sm"
            >
              <ArrowLeft className="size-5 shrink-0" aria-hidden />
              <span className="min-w-0">
                <span className="text-muted-foreground block text-xs">Bài trước</span>
                <span className="line-clamp-2 font-medium">{prev.title}</span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={`/kien-thuc/bai-hoc/${next.id}`}
              className="hover:border-primary/40 bg-card flex items-center justify-end gap-3 rounded-xl border p-4 text-right text-sm"
            >
              <span className="min-w-0">
                <span className="text-muted-foreground block text-xs">Bài tiếp theo</span>
                <span className="line-clamp-2 font-medium">{next.title}</span>
              </span>
              <ArrowRight className="size-5 shrink-0" aria-hidden />
            </Link>
          )}
        </nav>
      </article>

      {toc ? (
        <aside className="hidden xl:block">
          <Card className="sticky top-6 p-4">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <ListOrdered className="size-4" aria-hidden /> Mục lục bài học
            </p>
            <ol className="space-y-0.5 text-sm">
              {toc.map((t, i) => {
                const Icon = SECTION_META[t.key].icon;
                return (
                  <li key={t.id}>
                    <a
                      href={`#${t.id}`}
                      className="hover:bg-primary-soft hover:text-primary flex items-center gap-2 rounded-md px-2.5 py-2"
                    >
                      <Icon className={`size-4 shrink-0 ${SECTION_META[t.key].accent}`} aria-hidden />
                      <span className="line-clamp-1">
                        {i + 1}. {t.title}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </Card>
        </aside>
      ) : (
        materials.length > 1 && (
          <aside className="hidden xl:block">
            <Card className="sticky top-6 p-4">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <ListOrdered className="size-4" aria-hidden /> Mục lục bài học
              </p>
              <ol className="space-y-1 text-sm">
                {materials.map((m, i) => (
                  <li key={m.id}>
                    <a
                      href={`#hoc-lieu-${m.id}`}
                      className="hover:bg-primary-soft hover:text-primary flex items-center justify-between gap-2 rounded-md px-2.5 py-2"
                    >
                      <span className="line-clamp-1">
                        {i + 1}. {materialTitle(m)}
                      </span>
                      <span className="text-muted-foreground shrink-0 text-[11px] uppercase">
                        {m.type === "TEXT" ? "" : m.type}
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            </Card>
          </aside>
        )
      )}
    </div>
  );
}

// ---------------- Bai theo khung chuan ----------------

const sectionId = (m: Material) => `khoi-${m.sectionKey?.toLowerCase()}-${m.id}`;

function structuredToc(l: LessonDetail, materials: Material[]) {
  const out: { id: string; key: SectionBlockKey; title: string }[] = [];
  materials
    .filter((m) => m.sectionKey && m.sectionKey !== "REFERENCES")
    .forEach((m) =>
      out.push({ id: sectionId(m), key: m.sectionKey as SectionBlockKey, title: materialTitle(m) }),
    );
  if (l.quickCheckQuestionIds?.length)
    out.push({ id: "tu-kiem-tra", key: "QUICK_CHECK", title: "Tự kiểm tra nhanh" });
  if (materials.some((m) => m.sectionKey === "REFERENCES" || !m.sectionKey))
    out.push({ id: "tai-lieu-tham-khao", key: "REFERENCES", title: "Tài liệu tham khảo" });
  return out;
}

/** Bai co section_key: ve tung khoi theo kieu co dinh, hoc lieu khac (video, PDF, link) o cuoi bai. */
function StructuredBody({ lesson, materials }: { lesson: LessonDetail; materials: Material[] }) {
  const blocks = materials.filter((m) => m.sectionKey && m.sectionKey !== "REFERENCES");
  const refs = materials.filter((m) => m.sectionKey === "REFERENCES" || !m.sectionKey);
  return (
    <div className="mt-10 space-y-12" data-template={lesson.templateVersion ?? undefined}>
      {blocks.map((m) => (
        <section key={m.id} id={sectionId(m)} className="scroll-mt-24" aria-labelledby={`h-${m.id}`}>
          <SectionHeading
            blockKey={m.sectionKey as SectionBlockKey}
            title={materialTitle(m)}
            id={`h-${m.id}`}
          />
          <SectionBlock
            blockKey={m.sectionKey as SectionBlockKey}
            items={parseSectionBody(m.sectionKey, m.body)}
          />
        </section>
      ))}
      {refs.length > 0 && (
        <section id="tai-lieu-tham-khao" className="scroll-mt-24" aria-labelledby="h-refs">
          <SectionHeading blockKey="REFERENCES" title="Tài liệu tham khảo" id="h-refs" />
          <div className="space-y-6">
            {refs.map((m) => (
              <div key={m.id}>
                <h3 className="mb-2 font-semibold">{materialTitle(m)}</h3>
                <MaterialBody m={m} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function QuickCheckCard({ lesson }: { lesson: LessonDetail }) {
  const n = lesson.quickCheckQuestionIds?.length ?? 0;
  return (
    <Card
      id="tu-kiem-tra"
      className="mt-12 flex scroll-mt-24 flex-col gap-5 bg-gradient-to-br from-emerald-50/70 to-white p-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white">
          <ClipboardCheck className="size-6" aria-hidden />
        </span>
        <div>
          <p className="text-[13px] font-semibold tracking-wide text-emerald-700 uppercase">
            Tự kiểm tra nhanh
          </p>
          <h2 className="text-lg font-bold">{n} câu ngay sau bài học</h2>
          <p className="text-muted-foreground text-sm">
            Chấm ngay từng câu, kết quả được tính vào năng lực của em.
          </p>
        </div>
      </div>
      <QuickCheckButton lesson={lesson} />
    </Card>
  );
}
