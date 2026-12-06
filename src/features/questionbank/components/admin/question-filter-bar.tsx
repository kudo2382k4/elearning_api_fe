"use client";

import { X } from "lucide-react";
import { SmallSelect } from "@/components/admin/admin-ui";
import { usePassages } from "../../api";
import { DIFFICULTIES, DIFFICULTY_META, GRADES, SOURCE_META, TYPE_META } from "../../config";
import type { TopicIndex } from "../../hooks/use-topic-index";
import type { Difficulty, QuestionFilters, QuestionSource, QuestionType } from "../../types";
import { TopicPicker } from "./topic-picker";

export type FilterValues = Omit<QuestionFilters, "status" | "page" | "size">;

/** Hang bo loc + chip dang ap dung (✕ de bo) + "Xoa loc". */
export function QuestionFilterBar({
  index,
  value,
  onChange,
}: {
  index: TopicIndex;
  value: FilterValues;
  onChange: (patch: Partial<FilterValues>) => void;
}) {
  const passages = usePassages(value.subjectId, 1, 100);
  const chips: { key: keyof FilterValues; label: string }[] = [];
  if (value.subjectId)
    chips.push({
      key: "subjectId",
      label: `Môn: ${index.subjectById.get(value.subjectId)?.name ?? value.subjectId}`,
    });
  if (value.topicId)
    chips.push({
      key: "topicId",
      label: `Chuyên đề: ${index.byId.get(value.topicId)?.name ?? `#${value.topicId}`}`,
    });
  if (value.type) chips.push({ key: "type", label: TYPE_META[value.type].short });
  if (value.difficulty) chips.push({ key: "difficulty", label: DIFFICULTY_META[value.difficulty].label });
  if (value.grade) chips.push({ key: "grade", label: `Lớp ${value.grade}` });
  if (value.passageId) chips.push({ key: "passageId", label: `Ngữ liệu #${value.passageId}` });
  if (value.source) chips.push({ key: "source", label: `Nguồn: ${SOURCE_META[value.source].label}` });

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-2">
        <SmallSelect
          aria-label="Lọc theo môn"
          value={value.subjectId ?? ""}
          onChange={(e) =>
            onChange({
              subjectId: e.target.value ? Number(e.target.value) : undefined,
              topicId: undefined,
              passageId: undefined,
            })
          }
        >
          <option value="">Tất cả môn</option>
          {index.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </SmallSelect>
        <TopicPicker
          index={index}
          triggerLabel="Lọc theo chuyên đề"
          value={value.topicId ? [value.topicId] : []}
          onChange={(ids) => {
            const t = ids[0] ? index.byId.get(ids[0]) : undefined;
            onChange({ topicId: ids[0], ...(t ? { subjectId: t.subject.id } : {}) });
          }}
          subjectId={value.subjectId}
          placeholder="Chuyên đề (chính hoặc phụ)"
        />
        <SmallSelect
          aria-label="Lọc theo loại câu"
          value={value.type ?? ""}
          onChange={(e) => onChange({ type: (e.target.value || undefined) as QuestionType | undefined })}
        >
          <option value="">Mọi loại câu</option>
          <option value="MCQ_4">Trắc nghiệm</option>
          <option value="FILL_IN">Điền đáp án</option>
        </SmallSelect>
        <SmallSelect
          aria-label="Lọc theo mức độ"
          value={value.difficulty ?? ""}
          onChange={(e) => onChange({ difficulty: (e.target.value || undefined) as Difficulty | undefined })}
        >
          <option value="">Mọi mức độ</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {DIFFICULTY_META[d].label}
            </option>
          ))}
        </SmallSelect>
        <SmallSelect
          aria-label="Lọc theo lớp"
          value={value.grade ?? ""}
          onChange={(e) => onChange({ grade: e.target.value ? Number(e.target.value) : undefined })}
        >
          <option value="">Mọi lớp</option>
          {GRADES.map((g) => (
            <option key={g} value={g}>
              Lớp {g}
            </option>
          ))}
        </SmallSelect>
        <SmallSelect
          aria-label="Lọc theo nguồn"
          value={value.source ?? ""}
          onChange={(e) => onChange({ source: (e.target.value || undefined) as QuestionSource | undefined })}
        >
          <option value="">Mọi nguồn</option>
          <option value="INTERNAL">Nội bộ</option>
          <option value="AI_GENERATED">AI sinh</option>
        </SmallSelect>
        <SmallSelect
          aria-label="Lọc theo ngữ liệu chùm"
          value={value.passageId ?? ""}
          onChange={(e) => onChange({ passageId: e.target.value ? Number(e.target.value) : undefined })}
        >
          <option value="">Mọi ngữ liệu</option>
          {value.passageId && !passages.data?.items.some((p) => p.id === value.passageId) && (
            <option value={value.passageId}>Ngữ liệu #{value.passageId}</option>
          )}
          {(passages.data?.items ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              #{p.id} · {p.title ?? "(không tiêu đề)"}
            </option>
          ))}
        </SmallSelect>
      </div>
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <span
              key={c.key}
              className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 py-0.5 pr-1 pl-2.5 text-xs text-blue-800"
            >
              {c.label}
              <button
                type="button"
                aria-label={`Bỏ lọc ${c.label}`}
                onClick={() =>
                  onChange({
                    [c.key]: undefined,
                    ...(c.key === "subjectId" ? { topicId: undefined, passageId: undefined } : {}),
                  })
                }
                className="rounded-full p-0.5 hover:bg-blue-100"
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
          <button
            type="button"
            className="ml-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
            onClick={() =>
              onChange({
                subjectId: undefined,
                topicId: undefined,
                type: undefined,
                difficulty: undefined,
                grade: undefined,
                passageId: undefined,
              })
            }
          >
            Xóa lọc
          </button>
        </div>
      )}
    </div>
  );
}
