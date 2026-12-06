/**
 * Du lieu gia khu quan tri (hinh dang khop backend that). Chi dung khi chay `pnpm dev:mock`.
 * Mon / cay chuyen de / bai hoc lay tu fixture khu hoc sinh de hai khu nhat quan.
 */
import type { LessonDetail, Subject, TopicNode } from "@/features/content/types";
import type { BlueprintAdmin } from "@/features/exam/types/admin";
import type {
  ChangeType,
  Difficulty,
  OptionLabel,
  Passage,
  QuestionContent,
  QuestionDetail,
  QuestionStatus,
} from "@/features/questionbank/types";
import * as fx from "./student";

export const ADMIN_ID = 2;
const OTHER_AUTHOR = 7;
const REVIEWER = 3;

const NOW = Date.now();
const iso = (msAgo: number) => new Date(NOW - msAgo).toISOString();
const H = 3_600_000;
const D = 24 * H;

export interface MockQuestion {
  meta: Omit<QuestionDetail, "content" | "currentVersion">;
  versions: QuestionContent[];
}

export interface AdminDb {
  seq: number;
  subjects: Subject[];
  trees: Record<string, TopicNode[]>;
  lessons: Record<number, LessonDetail>;
  questions: MockQuestion[];
  passages: Omit<Passage, "questions">[];
  blueprints: BlueprintAdmin[];
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function topicSubject(trees: Record<string, TopicNode[]>, subjects: Subject[]) {
  const map = new Map<number, number>();
  for (const s of subjects) {
    const walk = (ns: TopicNode[]) =>
      ns.forEach((n) => {
        map.set(n.id, s.id);
        walk(n.children);
      });
    walk(trees[s.code] ?? []);
  }
  return map;
}

type Seed = {
  topic: number;
  diff: Difficulty;
  status: QuestionStatus;
  stem: string;
  options?: [string, string, string, string];
  correct?: OptionLabel;
  answer?: string;
  solution?: string;
  grade?: number;
  passage?: number;
  order?: number;
  ai?: boolean;
  mine?: boolean;
  versions?: { change: ChangeType; note?: string; stem?: string; correct?: OptionLabel }[];
  stats?: [number, number, number, number];
  irt?: [string, number, number, number, number];
  reject?: string;
};

const SEEDS: Seed[] = [
  {
    topic: 34,
    diff: "APPLICATION",
    status: "APPROVED",
    stem: "Tập nghiệm của phương trình $\\log_2(x^2 - 3x + 2) = 1$ là",
    options: ["$\\{0; 3\\}$", "$\\{1; 2\\}$", "$\\{0\\}$", "$\\{3\\}$"],
    correct: "A",
    solution:
      "Điều kiện $x^2 - 3x + 2 > 0$. Phương trình $\\Leftrightarrow x^2 - 3x + 2 = 2 \\Leftrightarrow x^2 - 3x = 0 \\Leftrightarrow x = 0$ hoặc $x = 3$ (đều thỏa).",
    versions: [
      { change: "HUMAN_CREATED", stem: "Tập nghiệm của phương trình $\\log_2(x^2 - 3x + 2) = 1$ là gì?" },
      { change: "HUMAN_EDITED", note: "Chuẩn hóa câu dẫn theo mẫu đề HSA" },
      { change: "ANSWER_FIXED", note: "Sửa đáp án: B → A (thiếu kiểm tra điều kiện)", correct: "A" },
    ],
    stats: [1520, 1004, 52_000, 2],
    irt: ["PL2", 1.12, 0.35, 0, 1520],
  },
  {
    topic: 34,
    diff: "COMPREHENSION",
    status: "IN_REVIEW",
    stem: "Cho $a > 0$, $a \\neq 1$. Giá trị của $\\log_a \\sqrt[3]{a^2}$ bằng",
    options: ["$\\dfrac{2}{3}$", "$\\dfrac{3}{2}$", "$6$", "$\\dfrac{1}{6}$"],
    correct: "A",
    solution: "$\\log_a a^{2/3} = \\dfrac{2}{3}$.",
  },
  {
    topic: 35,
    diff: "APPLICATION",
    status: "IN_REVIEW",
    stem: "Số nghiệm nguyên của bất phương trình $\\left(\\dfrac{1}{3}\\right)^{x^2 - 2x} > \\dfrac{1}{27}$ là",
    answer: "3",
    solution: "$x^2 - 2x < 3 \\Leftrightarrow -1 < x < 3$, các nghiệm nguyên: $0; 1; 2$.",
    mine: true,
  },
  {
    topic: 37,
    diff: "HIGH_APPLICATION",
    status: "IN_REVIEW",
    stem: "Có bao nhiêu giá trị nguyên của $m$ để hàm số $y = x^3 - 3mx^2 + 3(m^2 - 1)x$ đồng biến trên $(2; +\\infty)$?",
    options: ["Vô số", "$1$", "$2$", "$3$"],
    correct: "A",
    solution:
      "$y' = 3(x - m + 1)(x - m - 1) \\geq 0$ trên $(2;+\\infty) \\Leftrightarrow m + 1 \\leq 2 \\Leftrightarrow m \\leq 1$.",
    ai: true,
  },
  {
    topic: 38,
    diff: "APPLICATION",
    status: "DRAFT",
    stem: "Đường thẳng $y = x + m$ cắt đồ thị $y = \\dfrac{2x+1}{x-1}$ tại hai điểm phân biệt khi và chỉ khi",
    options: ["$m \\in \\mathbb{R}$", "$m > 1$", "$m < -1$", "$-1 < m < 1$"],
    correct: "A",
  },
  {
    topic: 39,
    diff: "RECOGNITION",
    status: "APPROVED",
    stem: "Cho cấp số cộng $(u_n)$ có $u_1 = 3$, công sai $d = 2$. Giá trị $u_{10}$ là",
    answer: "21",
    solution: "$u_{10} = u_1 + 9d = 3 + 18 = 21$.",
    grade: 11,
    stats: [2210, 2121, 21_000, 0],
    irt: ["PL1", 1, -2.1, 0, 2210],
  },
  {
    topic: 40,
    diff: "COMPREHENSION",
    status: "REJECTED",
    stem: "Môđun của số phức $z = 3 - 4i$ bằng",
    options: ["$5$", "$7$", "$1$", "$25$"],
    correct: "A",
    reject: "Câu quá dễ so với mức Thông hiểu; đề xuất hạ xuống Nhận biết hoặc tăng độ phức tạp.",
  },
  {
    topic: 41,
    diff: "APPLICATION",
    status: "APPROVED",
    stem: "Cho hình chóp đều $S.ABCD$ có cạnh đáy $a$, cạnh bên $a\\sqrt{2}$. Thể tích khối chóp bằng $\\dfrac{a^3\\sqrt{k}}{6}$. Giá trị của $k$ là",
    answer: "6",
    solution:
      "Chiều cao $h = \\sqrt{2a^2 - \\tfrac{a^2}{2}} = \\tfrac{a\\sqrt{6}}{2}$, $V = \\tfrac{1}{3}a^2 h = \\tfrac{a^3\\sqrt6}{6}$.",
    stats: [140, 12, 95_000, 1],
  },
  {
    topic: 31,
    diff: "COMPREHENSION",
    status: "APPROVED",
    stem: "Gieo một con xúc xắc cân đối hai lần. Xác suất để tổng số chấm bằng 7 là (viết dạng phân số tối giản hoặc số thập phân)",
    answer: "1/6",
    grade: 11,
    stats: [860, 840, 30_000, 0],
  },
  {
    topic: 36,
    diff: "HIGH_APPLICATION",
    status: "RETIRED",
    stem: "Một người gửi $100$ triệu đồng với lãi suất $6\\%$/năm, lãi kép. Sau ít nhất bao nhiêu năm số tiền vượt $150$ triệu?",
    options: ["$7$", "$6$", "$8$", "$9$"],
    correct: "A",
  },
  {
    topic: 12,
    diff: "RECOGNITION",
    status: "DRAFT",
    stem: "Đồ thị hàm số $y = \\dfrac{x - 1}{x + 2}$ có tiệm cận đứng là",
    options: ["$x = -2$", "$x = 1$", "$y = 1$", "$y = -2$"],
    correct: "A",
    mine: true,
  },
  // ---- Van: chum 5 cau (ngu lieu #12) ----
  ...[
    [
      "Phương thức biểu đạt chính của đoạn trích là",
      ["Nghị luận", "Tự sự", "Miêu tả", "Biểu cảm"],
      "A",
      "APPROVED",
    ],
    [
      "Theo đoạn trích, điều gì giúp con người vượt qua nghịch cảnh?",
      ["Niềm tin", "Tiền bạc", "Danh vọng", "May mắn"],
      "A",
      "APPROVED",
    ],
    [
      "Biện pháp tu từ nổi bật trong câu in đậm là",
      ["Điệp ngữ", "Hoán dụ", "Nói quá", "Nhân hóa"],
      "A",
      "IN_REVIEW",
    ],
    [
      "Từ “vững chãi” trong đoạn trích gần nghĩa nhất với",
      ["Kiên định", "Cứng nhắc", "To lớn", "Nặng nề"],
      "A",
      "DRAFT",
    ],
  ].map(([stem, options, correct, status], i): Seed => ({
    topic: 51,
    diff: i < 2 ? "RECOGNITION" : "COMPREHENSION",
    status: status as QuestionStatus,
    stem: stem as string,
    options: options as [string, string, string, string],
    correct: correct as OptionLabel,
    passage: 12,
    order: i + 1,
  })),
  {
    topic: 52,
    diff: "COMPREHENSION",
    status: "APPROVED",
    stem: "Mục đích chính của văn bản thông tin trên là",
    options: [
      "Cung cấp số liệu về tiêu thụ nước",
      "Kể lại một câu chuyện",
      "Bày tỏ cảm xúc",
      "Thuyết phục mua hàng",
    ],
    correct: "A",
    passage: 13,
    order: 1,
    stats: [410, 395, 40_000, 0],
  },
  {
    topic: 71,
    diff: "APPLICATION",
    status: "APPROVED",
    stem: "Một con lắc lò xo dao động điều hòa với chu kì $T = 0{,}4\\ \\text{s}$. Tần số góc của dao động (rad/s, làm tròn đến hàng phần mười) là",
    answer: "15.7",
    stats: [300, 51, 70_000, 3],
  },
  {
    topic: 72,
    diff: "COMPREHENSION",
    status: "DRAFT",
    stem: "Chiết suất tuyệt đối của một môi trường luôn",
    options: ["lớn hơn hoặc bằng 1", "nhỏ hơn 1", "bằng 0", "âm"],
    correct: "A",
  },
  {
    topic: 81,
    diff: "RECOGNITION",
    status: "APPROVED",
    stem: "Kim loại kiềm nào có nhiệt độ nóng chảy thấp nhất?",
    options: ["Cs", "Li", "Na", "K"],
    correct: "A",
  },
  {
    topic: 91,
    diff: "APPLICATION",
    status: "IN_REVIEW",
    stem: "Phép lai $Aa \\times Aa$ cho tỉ lệ kiểu hình trội ở đời con là (viết số thập phân)",
    answer: "0.75",
    ai: true,
  },
  {
    topic: 101,
    diff: "RECOGNITION",
    status: "APPROVED",
    stem: "Cách mạng tháng Tám năm 1945 thành công đã khai sinh ra",
    options: [
      "Nước Việt Nam Dân chủ Cộng hòa",
      "Nước Cộng hòa miền Nam",
      "Liên bang Đông Dương",
      "Quốc gia Việt Nam",
    ],
    correct: "A",
  },
  {
    topic: 111,
    diff: "COMPREHENSION",
    status: "DRAFT",
    stem: "Đặc điểm khí hậu nổi bật của miền Bắc nước ta là",
    options: ["Có mùa đông lạnh", "Nóng quanh năm", "Mưa quanh năm", "Không có gió mùa"],
    correct: "A",
  },
  {
    topic: 121,
    diff: "COMPREHENSION",
    status: "APPROVED",
    stem: "The word **“sustainable”** in paragraph 2 is closest in meaning to",
    options: ["long-lasting", "expensive", "temporary", "dangerous"],
    correct: "A",
  },
];

/** Them cau toan de danh sach dai (thu phan trang). */
for (let i = 0; i < 28; i++) {
  const statuses: QuestionStatus[] = ["APPROVED", "APPROVED", "APPROVED", "DRAFT", "IN_REVIEW", "REJECTED"];
  const diffs: Difficulty[] = [
    "RECOGNITION",
    "COMPREHENSION",
    "COMPREHENSION",
    "APPLICATION",
    "APPLICATION",
    "HIGH_APPLICATION",
  ];
  const topics = [34, 35, 37, 38, 39, 41];
  const a = i + 2;
  SEEDS.push({
    topic: topics[i % topics.length]!,
    diff: diffs[i % diffs.length]!,
    status: statuses[i % statuses.length]!,
    stem: `Giá trị của biểu thức $P = \\log_{${a}} ${a * a} + ${a}^{0}$ bằng`,
    answer: "3",
    solution: `$\\log_{${a}} ${a}^2 = 2$ và $${a}^0 = 1$ nên $P = 3$.`,
    reject:
      statuses[i % statuses.length] === "REJECTED" ? "Trùng dạng với câu đã có trong ngân hàng." : undefined,
    stats:
      statuses[i % statuses.length] === "APPROVED"
        ? [100 + i * 13, 60 + i * 9, 40_000 + i * 900, i % 3]
        : undefined,
  });
}

const PASSAGE_12 = `**Đọc đoạn trích sau và trả lời các câu hỏi:**

Người ta thường nói, nghịch cảnh là phép thử của bản lĩnh. Nhưng **điều giữ con người vững chãi trước giông bão không phải là sức mạnh cơ bắp, mà là niềm tin** — niềm tin vào bản thân, vào những người quanh mình và vào một ngày mai tốt đẹp hơn. Niềm tin ấy không tự nhiên mà có; nó được vun đắp từ những điều nhỏ bé mỗi ngày…

*(Theo một bài báo về kĩ năng sống)*`;

const PASSAGE_13 = `**Bảng: Lượng nước tiêu thụ bình quân (lít/người/ngày)**

| Năm | Thành thị | Nông thôn |
| --- | --- | --- |
| 2015 | 120 | 80 |
| 2020 | 135 | 92 |
| 2025 | 150 | 105 |

Lượng nước tiêu thụ tăng đều qua các năm, trong đó tốc độ tăng ở nông thôn cao hơn thành thị.`;

export function seedAdminDb(): AdminDb {
  const subjects = clone(fx.subjects);
  const trees = clone(fx.trees);
  // vai thong tin quan tri de man kien thuc co du lieu: trong so, chuyen de an
  const math = trees.MATH!;
  math[0]!.examWeight = 0.45;
  math[1]!.examWeight = 0.3;
  math[2]!.examWeight = 0.25;
  math[0]!.children[3]!.isActive = false; // "So phuc" dang an
  math[0]!.children[0]!.examWeight = 0.125;

  const lessons: Record<number, LessonDetail> = clone(fx.lessons);
  const tSubject = topicSubject(trees, subjects);

  const passages: AdminDb["passages"] = [
    {
      id: 12,
      subjectId: 2,
      title: "Niềm tin trước nghịch cảnh",
      content: PASSAGE_12,
      createdAt: iso(20 * D),
      updatedAt: iso(2 * D),
    },
    {
      id: 13,
      subjectId: 2,
      title: "Số liệu tiêu thụ nước sinh hoạt",
      content: PASSAGE_13,
      createdAt: iso(15 * D),
      updatedAt: iso(5 * D),
    },
    {
      id: 14,
      subjectId: 3,
      title: "Thí nghiệm con lắc đơn",
      content:
        "Một nhóm học sinh đo chu kì con lắc đơn với chiều dài dây thay đổi từ $0{,}5$ m đến $1{,}2$ m…",
      createdAt: iso(3 * D),
      updatedAt: iso(3 * D),
    },
  ];

  const questions: MockQuestion[] = SEEDS.map((s, i) => {
    const id = 101 + i;
    const created = iso((60 - i) * D);
    const updated = iso(i * 5 * H + 30 * 60_000);
    const author = s.mine ? ADMIN_ID : OTHER_AUTHOR;
    const base: Omit<QuestionContent, "versionNo" | "changeType" | "changeNote" | "createdAt"> = {
      stem: s.stem,
      options: s.options
        ? s.options.map((content, k) => ({ label: "ABCD"[k] as OptionLabel, content }))
        : null,
      correctOption: s.options ? (s.correct ?? "A") : null,
      answerValue: s.options ? null : (s.answer ?? null),
      solution: s.solution ?? null,
      changedBy: author,
    };
    const steps = s.versions ?? [{ change: (s.ai ? "AI_GENERATED" : "HUMAN_CREATED") as ChangeType }];
    const versions: QuestionContent[] = steps.map((v, k) => ({
      ...base,
      versionNo: k + 1,
      stem: v.stem ?? base.stem,
      correctOption: steps.slice(k + 1).some((x) => x.change === "ANSWER_FIXED") ? "B" : base.correctOption,
      changeType: v.change,
      changeNote: v.note ?? null,
      changedBy: k === 0 ? author : ADMIN_ID,
      createdAt: iso((60 - i - k * 7) * D),
    }));
    const reviewed = s.status === "APPROVED" || s.status === "REJECTED" || s.status === "RETIRED";
    return {
      meta: {
        id,
        questionType: s.options ? "MCQ_4" : "FILL_IN",
        subjectId: tSubject.get(s.topic) ?? 1,
        primaryTopicId: s.topic,
        secondaryTopicIds: s.topic === 34 ? [35] : [],
        grade: s.grade ?? 12,
        difficulty: s.diff,
        status: s.status,
        source: s.ai ? "AI_GENERATED" : "INTERNAL",
        passageId: s.passage ?? null,
        clusterOrder: s.order ?? null,
        createdBy: author,
        reviewedBy: reviewed ? REVIEWER : null,
        reviewedAt: reviewed ? iso(i * 3 * H + D) : null,
        reviewNote: s.reject ?? (reviewed && s.status !== "REJECTED" ? "Đạt yêu cầu." : null),
        irt: s.irt
          ? {
              model: s.irt[0] as "PL1" | "PL2",
              a: s.irt[1],
              b: s.irt[2],
              c: s.irt[3],
              sampleSize: s.irt[4],
              calibratedAt: iso(7 * D),
            }
          : { model: "NONE", a: null, b: null, c: null, sampleSize: null, calibratedAt: null },
        stats: s.stats
          ? {
              attemptCount: s.stats[0],
              correctCount: s.stats[1],
              avgTimeMs: s.stats[2],
              flagCount: s.stats[3],
            }
          : { attemptCount: 0, correctCount: 0, avgTimeMs: null, flagCount: 0 },
        createdAt: created,
        updatedAt: updated,
      },
      versions,
    };
  });

  const blueprints: BlueprintAdmin[] = [
    {
      id: 1,
      code: "HSA_FULL_2026",
      name: "Đề thi thử HSA chuẩn 2026",
      description: "Cấu trúc 3 phần theo đề thi đánh giá năng lực ĐHQGHN.",
      breakSeconds: 120,
      isActive: true,
      updatedAt: iso(4 * D),
      parts: [
        {
          partNo: 1,
          title: "Toán học và xử lí số liệu",
          durationMinutes: 75,
          quotas: [
            q("MATH", "SINGLE", "MCQ_4", "RECOGNITION", 7),
            q("MATH", "SINGLE", "MCQ_4", "COMPREHENSION", 12),
            q("MATH", "SINGLE", "MCQ_4", "APPLICATION", 12),
            q("MATH", "SINGLE", "MCQ_4", "HIGH_APPLICATION", 4),
            q("MATH", "SINGLE", "FILL_IN", "RECOGNITION", 3),
            q("MATH", "SINGLE", "FILL_IN", "APPLICATION", 6),
            q("MATH", "SINGLE", "FILL_IN", "HIGH_APPLICATION", 6),
          ],
        },
        {
          partNo: 2,
          title: "Văn học – Ngôn ngữ",
          durationMinutes: 60,
          quotas: [
            q("LITERATURE", "SINGLE", "MCQ_4", null, 20),
            q("LITERATURE", "CLUSTER", null, null, 6, 5),
          ],
        },
        {
          partNo: 3,
          title: "Khoa học / Tiếng Anh",
          durationMinutes: 60,
          quotas: [
            q("PHYSICS", "SINGLE", null, null, 17),
            q("CHEMISTRY", "SINGLE", null, null, 17),
            q("BIOLOGY", "SINGLE", null, null, 17),
            q("HISTORY", "SINGLE", null, null, 17),
            q("GEOGRAPHY", "SINGLE", null, null, 16),
            q("ENGLISH", "SINGLE", "MCQ_4", null, 30),
            q("ENGLISH", "CLUSTER", null, null, 4, 5),
          ],
        },
      ],
    },
    {
      id: 2,
      code: "HSA_MINI_TOAN",
      name: "Đề rút gọn – chỉ phần Toán",
      description: "Luyện nhanh 30 phút cho phần 1.",
      breakSeconds: 0,
      isActive: false,
      updatedAt: iso(12 * D),
      parts: [
        {
          partNo: 1,
          title: "Toán học",
          durationMinutes: 30,
          quotas: [
            q("MATH", "SINGLE", null, "RECOGNITION", 4),
            q("MATH", "SINGLE", null, "COMPREHENSION", 6),
            q("MATH", "SINGLE", null, "APPLICATION", 6),
            q("MATH", "SINGLE", null, "HIGH_APPLICATION", 4),
          ],
        },
      ],
    },
  ];

  return { seq: 1000, subjects, trees, lessons, questions, passages, blueprints };
}

function q(
  subjectCode: BlueprintAdmin["parts"][number]["quotas"][number]["subjectCode"],
  kind: "SINGLE" | "CLUSTER",
  questionType: "MCQ_4" | "FILL_IN" | null,
  difficulty: Difficulty | null,
  quantity: number,
  clusterSize: number | null = null,
) {
  return {
    subjectCode,
    kind,
    questionType,
    difficulty,
    quantity,
    clusterSize,
    questionCount: kind === "CLUSTER" ? quantity * (clusterSize ?? 0) : quantity,
  };
}
