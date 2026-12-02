/**
 * Du lieu gia cho khu hoc sinh (hinh dang khop backend that). Chi dung khi chay `pnpm dev:mock`.
 */
import type { LessonDetail, LessonSummary, Subject, TopicNode } from "@/features/content/types";
import type {
  AttemptSummary,
  Blueprint,
  ExamCurrentPart,
  ExamResult,
  ExamState,
  ReviewQuestion,
} from "@/features/exam/types";
import type { Ability, Breakdown, LearningOverview, Recommendation } from "@/features/learning/types";

const NOW = Date.now();
const iso = (msAgo: number) => new Date(NOW - msAgo).toISOString();
const DAY = 86_400_000;

export const subjects: Subject[] = (
  [
    ["MATH", "Toán học và Xử lí số liệu", 1],
    ["LITERATURE", "Văn học – Ngôn ngữ", 2],
    ["PHYSICS", "Vật lí", 3],
    ["CHEMISTRY", "Hóa học", 3],
    ["BIOLOGY", "Sinh học", 3],
    ["HISTORY", "Lịch sử", 3],
    ["GEOGRAPHY", "Địa lí", 3],
    ["ENGLISH", "Tiếng Anh", 3],
  ] as const
).map(([code, name, examPart], i) => ({
  id: i + 1,
  code,
  name,
  examPart,
  displayOrder: i + 1,
  isActive: true,
}));

const node = (
  id: number,
  name: string,
  level: number,
  children: TopicNode[] = [],
  grade: number | null = null,
): TopicNode => ({
  id,
  name,
  level,
  grade,
  displayOrder: id,
  examWeight: null,
  isActive: true,
  children,
});

export const trees: Record<string, TopicNode[]> = {
  MATH: [
    node(10, "Số học và Đại số", 1, [
      node(11, "Số học & Hàm số lũy thừa", 2, [
        node(34, "Logarit và phương trình mũ", 3, [], 12),
        node(35, "Bất phương trình mũ", 3, [], 12),
        node(36, "Ứng dụng thực tế của logarit", 3, [], 12),
      ]),
      node(12, "Hàm số và đồ thị", 2, [
        node(37, "Khảo sát hàm số", 3, [], 12),
        node(38, "Tương giao đồ thị", 3, [], 12),
      ]),
      node(13, "Dãy số, cấp số cộng & cấp số nhân", 2, [node(39, "Dãy số và cấp số cộng", 3, [], 11)]),
      node(14, "Số phức", 2, [node(40, "Số phức và ứng dụng hình học", 3, [], 12)]),
    ]),
    node(20, "Hình học và Đo lường", 1, [
      node(21, "Hình học không gian", 2, [node(41, "Thể tích khối chóp", 3, [], 12)]),
    ]),
    node(30, "Thống kê và Xác suất", 1, [node(31, "Xác suất cổ điển", 2)]),
  ],
  LITERATURE: [
    node(50, "Đọc hiểu văn bản", 1, [
      node(51, "Biện pháp tu từ cú pháp", 2),
      node(52, "Đọc hiểu văn bản thông tin", 2),
    ]),
    node(60, "Tiếng Việt", 1, [node(61, "Từ vựng và ngữ nghĩa", 2)]),
  ],
  PHYSICS: [
    node(70, "Dao động và sóng", 1, [node(71, "Dao động cơ học điều hòa", 2), node(72, "Quang hình học", 2)]),
  ],
  CHEMISTRY: [node(80, "Hóa vô cơ", 1, [node(81, "Kim loại kiềm", 2)])],
  BIOLOGY: [node(90, "Di truyền học", 1, [node(91, "Quy luật Menđen", 2)])],
  HISTORY: [node(100, "Lịch sử Việt Nam", 1, [node(101, "Cách mạng tháng Tám", 2)])],
  GEOGRAPHY: [node(110, "Địa lí tự nhiên", 1, [node(111, "Khí hậu Việt Nam", 2)])],
  ENGLISH: [node(120, "Reading", 1, [node(121, "Reading comprehension", 2)])],
};

export const lessonsByTopic: Record<number, LessonSummary[]> = {
  34: [
    {
      id: 1,
      topicId: 34,
      title: "Định nghĩa và các tính chất cơ bản của Logarit",
      summary:
        "Nắm vững điều kiện cơ số, logarit tự nhiên ln(x) và thập phân log(x), các đẳng thức biến đổi căn bản & quy tắc đổi cơ số.",
      displayOrder: 1,
      isActive: true,
    },
    {
      id: 2,
      topicId: 34,
      title: "Phương pháp đưa về cùng cơ số trong phương trình mũ",
      summary:
        "Các dạng biến đổi phương trình a^f(x) = a^g(x) và điều kiện tương đương kèm bài tập mẫu và mẹo bấm máy tính Casio.",
      displayOrder: 2,
      isActive: true,
    },
    {
      id: 3,
      topicId: 34,
      title: "Phương pháp đặt ẩn phụ và logarit hóa",
      summary:
        "Nhận diện biểu thức bậc hai đối với a^x, kỹ thuật hạ bậc và đánh giá khoảng nghiệm khi giải bài toán có chứa tham số m.",
      displayOrder: 3,
      isActive: true,
    },
  ],
};

const lessonBody = `Trong kỳ thi HSA, các câu hỏi dạng giải phương trình mũ và logarit thường lồng ghép tham số hoặc yêu cầu tìm số nghiệm nguyên. Nắm vững việc biến đổi về **cùng một cơ số** là chìa khóa xử lý nhanh dưới 60 giây.

### Công thức đổi cơ số

$$\\log_a b = \\frac{\\log_c b}{\\log_c a} \\quad (0 < a, c \\neq 1;\\ b > 0)$$

### Tích & thương logarit

$$\\log_a (x \\cdot y) = \\log_a x + \\log_a y$$

### Quy trình 3 bước giải mẫu

1. **Tìm tập xác định & nhận dạng cơ số gốc.** Ví dụ $4^{x+1} - 3\\cdot 2^{x+2} + 32 = 0$: nhận thấy $4^{x+1} = 4\\cdot(2^x)^2$.
2. **Đặt ẩn phụ** $t = 2^x\\ (t > 0)$, phương trình thành $4t^2 - 12t + 32 = 0$.
3. **Giải ẩn phụ và kiểm tra điều kiện**, rồi suy ra $x = \\log_2 t$.

| Dạng | Cách làm |
|---|---|
| $a^{f(x)} = a^{g(x)}$ | $f(x) = g(x)$ |
| $a^{f(x)} = b$ | $f(x) = \\log_a b$ |`;

export const lessons: Record<number, LessonDetail> = {
  2: {
    id: 2,
    topicId: 34,
    topicName: "Logarit và phương trình mũ",
    title: "Phương pháp đưa về cùng cơ số trong phương trình mũ & logarit",
    summary:
      "Nhận dạng dạng toán a^f(x) = b và a^f(x) = a^g(x), các quy tắc lấy logarit hai vế, chú ý điều kiện tồn tại cơ số dương khác 1 để tránh bẫy nghiệm ngoại lai.",
    displayOrder: 2,
    isActive: true,
    materials: [
      {
        id: 21,
        type: "TEXT",
        title: "Lý thuyết cốt lõi & Công thức đổi cơ số",
        url: null,
        body: lessonBody,
        displayOrder: 1,
      },
      {
        id: 22,
        type: "VIDEO",
        title: "Video bài giảng trực quan",
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        body: null,
        displayOrder: 2,
      },
      {
        id: 23,
        type: "PDF",
        title: "Tài liệu PDF tóm tắt",
        url: "https://example.com/tai-lieu/so-tay-cong-thuc-mu-logarit.pdf",
        body: null,
        displayOrder: 3,
      },
      {
        id: 24,
        type: "LINK",
        title: "Ngân hàng 50 câu tự luyện có đáp án chi tiết",
        url: "https://vnu.edu.vn/",
        body: null,
        displayOrder: 4,
      },
    ],
  },
};
lessons[1] = {
  ...lessons[2],
  id: 1,
  title: lessonsByTopic[34][0].title,
  displayOrder: 1,
  materials: lessons[2].materials.slice(0, 1),
};
lessons[3] = {
  ...lessons[2],
  id: 3,
  title: lessonsByTopic[34][2].title,
  displayOrder: 3,
  materials: lessons[2].materials.slice(0, 1),
};

export const overview: LearningOverview = {
  totalAnswered: 1284,
  totalCorrect: 878,
  accuracy: 0.684,
  answeredLast7Days: 86,
  activeDaysLast7: 5,
  streakDays: 6,
  wrongBookActive: 37,
  wrongBookMastered: 12,
  topicsByLevel: { SOLID: 8, NEEDS_WORK: 5, WEAK: 3, INSUFFICIENT_DATA: 14 },
};

export const recommendations: Recommendation[] = [
  {
    topicId: 34,
    topicName: "Logarit và phương trình mũ",
    subjectCode: "MATH",
    masteryLevel: "WEAK",
    attempted: 46,
    recentCorrectRate: 0.42,
    priority: 0.35,
    reason: "Tỉ lệ đúng 20 câu gần nhất: 42% — cần ôn lại kiến thức nền trước khi luyện câu khó",
    suggestedPractice: {
      type: "TOPIC",
      topicIds: [34],
      difficulties: ["RECOGNITION", "COMPREHENSION"],
      count: 10,
    },
  },
  {
    topicId: 51,
    topicName: "Biện pháp tu từ cú pháp",
    subjectCode: "LITERATURE",
    masteryLevel: "NEEDS_WORK",
    attempted: 30,
    recentCorrectRate: 0.65,
    priority: 0.2,
    reason: "Tỉ lệ đúng 65% — hay nhầm lẫn giữa chêm xen và lặp cú pháp",
    suggestedPractice: { type: "TOPIC", topicIds: [51], difficulties: [], count: 10 },
  },
  {
    topicId: 71,
    topicName: "Dao động cơ học điều hòa",
    subjectCode: "PHYSICS",
    masteryLevel: "INSUFFICIENT_DATA",
    attempted: 4,
    recentCorrectRate: null,
    priority: 0.1,
    reason: "Mới làm 4 câu — làm thêm 6 câu để hệ thống đánh giá được",
    suggestedPractice: { type: "TOPIC", topicIds: [71], difficulties: [], count: 6 },
  },
];

const ab = (
  topicId: number,
  topicName: string,
  parentId: number,
  subjectCode: string,
  attempted: number,
  correct: number,
  recent: number | null,
  masteryLevel: Ability["masteryLevel"],
  avgTimeMs: number | null,
  benchmarkMs: number,
): Ability => ({
  topicId,
  topicName,
  parentId,
  level: 3,
  subjectCode,
  attempted,
  correct,
  correctRate: attempted ? correct / attempted : null,
  recentCorrectRate: recent,
  masteryLevel,
  avgTimeMs,
  benchmarkMs,
  slow: avgTimeMs != null && attempted >= 10 && avgTimeMs > benchmarkMs,
  minRequired: 10,
});

export const abilities: Ability[] = [
  ab(34, "Phương trình mũ và logarit", 11, "MATH", 46, 24, 0.42, "WEAK", 95_000, 90_000),
  ab(37, "Hàm số và đồ thị", 12, "MATH", 82, 52, 0.65, "NEEDS_WORK", 82_000, 90_000),
  ab(39, "Dãy số và Cấp số cộng", 13, "MATH", 35, 31, 0.85, "SOLID", 75_000, 90_000),
  ab(40, "Số phức và ứng dụng hình học", 14, "MATH", 4, 3, null, "INSUFFICIENT_DATA", null, 100_000),
  {
    ...ab(51, "Biện pháp tu từ cú pháp", 50, "LITERATURE", 30, 19, 0.65, "NEEDS_WORK", 70_000, 72_000),
    level: 2,
  },
  {
    ...ab(71, "Dao động cơ học điều hòa", 70, "PHYSICS", 4, 2, null, "INSUFFICIENT_DATA", null, 70_000),
    level: 2,
  },
];

export const breakdown = (days: number): Breakdown => ({
  days,
  subjectCode: null,
  totalAnswered: 435,
  byDifficulty: [
    { difficulty: "RECOGNITION", attempted: 120, correct: 66, correctRate: 0.55, avgTimeMs: 45_000 },
    { difficulty: "COMPREHENSION", attempted: 180, correct: 130, correctRate: 0.72, avgTimeMs: 70_000 },
    { difficulty: "APPLICATION", attempted: 95, correct: 60, correctRate: 0.63, avgTimeMs: 100_000 },
    { difficulty: "HIGH_APPLICATION", attempted: 40, correct: 15, correctRate: 0.38, avgTimeMs: 150_000 },
  ],
  slowButCorrect: [
    {
      topicId: 42,
      topicName: "Hàm số lượng giác",
      correctAnswers: 14,
      avgCorrectTimeMs: 130_000,
      benchmarkMs: 90_000,
    },
    {
      topicId: 52,
      topicName: "Đọc hiểu văn bản thông tin",
      correctAnswers: 11,
      avgCorrectTimeMs: 110_000,
      benchmarkMs: 72_000,
    },
  ],
});

const part3Options = [
  ["Q01", "LÍ - HÓA - SINH (TỰ CHỌN)", ["PHYSICS", "CHEMISTRY", "BIOLOGY"]],
  ["Q02", "LÍ - HÓA - SỬ (TỰ CHỌN)", ["PHYSICS", "CHEMISTRY", "HISTORY"]],
  ["Q03", "LÍ - HÓA - ĐỊA (TỰ CHỌN)", ["PHYSICS", "CHEMISTRY", "GEOGRAPHY"]],
  ["Q04", "LÍ - SINH - SỬ (TỰ CHỌN)", ["PHYSICS", "BIOLOGY", "HISTORY"]],
  ["Q05", "LÍ - SINH - ĐỊA (TỰ CHỌN)", ["PHYSICS", "BIOLOGY", "GEOGRAPHY"]],
  ["Q06", "HÓA - SINH - SỬ (TỰ CHỌN)", ["CHEMISTRY", "BIOLOGY", "HISTORY"]],
  ["Q07", "HÓA - SINH - ĐỊA (TỰ CHỌN)", ["CHEMISTRY", "BIOLOGY", "GEOGRAPHY"]],
  ["Q08", "LÍ - SỬ - ĐỊA (TỰ CHỌN)", ["PHYSICS", "HISTORY", "GEOGRAPHY"]],
  ["Q09", "HÓA - SỬ - ĐỊA (TỰ CHỌN)", ["CHEMISTRY", "HISTORY", "GEOGRAPHY"]],
  ["Q10", "SINH - SỬ - ĐỊA (TỰ CHỌN)", ["BIOLOGY", "HISTORY", "GEOGRAPHY"]],
  ["Q11", "TIẾNG ANH", ["ENGLISH"]],
] as const;

export const blueprints: Blueprint[] = [
  {
    code: "HSA_FULL_2026",
    name: "Đề thi thử HSA Toàn phần 2026 — Chuẩn ma trận khảo thí",
    description: null,
    breakSeconds: 120,
    parts: [
      { partNo: 1, title: "Toán học & Xử lý số liệu", durationMinutes: 75, questionCount: 50, options: null },
      { partNo: 2, title: "Ngôn ngữ – Văn học", durationMinutes: 60, questionCount: 50, options: null },
      {
        partNo: 3,
        title: "Khoa học hoặc Tiếng Anh",
        durationMinutes: 60,
        questionCount: null,
        options: part3Options.map(([code, label, subj]) => ({
          code,
          label,
          subjects: [...subj],
          questionCount: code === "Q11" ? 50 : 51,
        })),
      },
    ],
  },
];

export const history: AttemptSummary[] = [
  {
    attemptId: 108,
    blueprintCode: "HSA_FULL_2026",
    blueprintName: "Đề HSA Toàn phần 2026 - Số 07",
    status: "SUBMITTED",
    startedAt: iso(1 * DAY + 188 * 60_000),
    finishedAt: iso(1 * DAY),
    totalQuestions: 151,
    totalCorrect: 103,
    score: 102,
  },
  {
    attemptId: 107,
    blueprintCode: "HSA_FULL_2026",
    blueprintName: "Đề HSA Toàn phần 2026 - Số 06",
    status: "AUTO_SUBMITTED",
    startedAt: iso(7 * DAY + 195 * 60_000),
    finishedAt: iso(7 * DAY),
    totalQuestions: 151,
    totalCorrect: 91,
    score: 90,
  },
  {
    attemptId: 106,
    blueprintCode: "HSA_FULL_2026",
    blueprintName: "Đề HSA Toàn phần 2026 - Số 05",
    status: "SUBMITTED",
    startedAt: iso(14 * DAY + 182 * 60_000),
    finishedAt: iso(14 * DAY),
    totalQuestions: 151,
    totalCorrect: 97,
    score: 96,
  },
  {
    attemptId: 105,
    blueprintCode: "HSA_FULL_2026",
    blueprintName: "Đề HSA Tự luyện",
    status: "ABANDONED",
    startedAt: iso(18 * DAY + 12 * 60_000),
    finishedAt: iso(18 * DAY),
    totalQuestions: null,
    totalCorrect: null,
    score: null,
  },
  {
    attemptId: 104,
    blueprintCode: "HSA_FULL_2026",
    blueprintName: "Đề HSA Toàn phần 2026 - Số 04",
    status: "SUBMITTED",
    startedAt: iso(21 * DAY + 190 * 60_000),
    finishedAt: iso(21 * DAY),
    totalQuestions: 151,
    totalCorrect: 93,
    score: 92,
  },
  {
    attemptId: 103,
    blueprintCode: "HSA_FULL_2026",
    blueprintName: "Đề HSA Toàn phần 2026 - Số 03",
    status: "SUBMITTED",
    startedAt: iso(28 * DAY + 192 * 60_000),
    finishedAt: iso(28 * DAY),
    totalQuestions: 151,
    totalCorrect: 89,
    score: 88,
  },
];

export const result = (attemptId: number): ExamResult => {
  const h = history.find((x) => x.attemptId === attemptId) ?? history[0];
  const prev = history.filter((x) => x.attemptId < h.attemptId && x.score != null)[0];
  return {
    attemptId: h.attemptId,
    blueprintName: h.blueprintName,
    status: h.status,
    startedAt: h.startedAt,
    finishedAt: h.finishedAt,
    totalQuestions: 150,
    totalCorrect: 102,
    score: Number(h.score ?? 0),
    percent: 68,
    parts: [
      {
        partNo: 1,
        title: "Tư duy định lượng",
        questionCount: 50,
        correctCount: 34,
        percent: 68,
        durationSeconds: 52 * 60 + 10,
        autoSubmitted: false,
      },
      {
        partNo: 2,
        title: "Tư duy định tính",
        questionCount: 50,
        correctCount: 38,
        percent: 76,
        durationSeconds: 56 * 60 + 40,
        autoSubmitted: false,
      },
      {
        partNo: 3,
        title: "Q01: LÍ - HÓA - SINH (TỰ CHỌN)",
        questionCount: 50,
        correctCount: 30,
        percent: 60,
        durationSeconds: 60 * 60,
        autoSubmitted: true,
      },
    ],
    comparison: prev
      ? {
          previousAttemptId: prev.attemptId,
          previousScore: Number(prev.score),
          delta: Number(h.score) - Number(prev.score),
        }
      : null,
  };
};

function mockCurrentPart(partNo: number, deadline: string): ExamCurrentPart {
  if (partNo === 1) {
    return {
      partNo: 1,
      title: "Toán học & Xử lý số liệu",
      deadline,
      passages: [],
      questions: [
        {
          number: 1,
          questionId: 1001,
          type: "MCQ_4",
          subjectCode: "MATH",
          stem: "Tìm số nghiệm nguyên của bất phương trình $\\log_2(x^2 - 3x) \\le 2$.",
          options: [
            { label: "A", content: "2 nghiệm" },
            { label: "B", content: "3 nghiệm" },
            { label: "C", content: "4 nghiệm" },
            { label: "D", content: "Vô số nghiệm" },
          ],
          passageId: null,
          chosen: null,
          filled: null,
          flagged: false,
          timeMs: 0,
        },
        {
          number: 2,
          questionId: 1002,
          type: "MCQ_4",
          subjectCode: "MATH",
          stem: "Đạo hàm của hàm số $y = e^{2x}$ là:",
          options: [
            { label: "A", content: "$2e^{2x}$" },
            { label: "B", content: "$e^{2x}$" },
            { label: "C", content: "$2xe^{2x-1}$" },
            { label: "D", content: "$\\frac{1}{2}e^{2x}$" },
          ],
          passageId: null,
          chosen: null,
          filled: null,
          flagged: false,
          timeMs: 0,
        },
        {
          number: 3,
          questionId: 1003,
          type: "FILL_IN",
          subjectCode: "MATH",
          stem: "Cho hàm số $f(x) = x^3 - 3x + 2$. Tính giá trị lớn nhất của $f(x)$ trên đoạn $[-2; 2]$.",
          options: null,
          passageId: null,
          chosen: null,
          filled: null,
          flagged: false,
          timeMs: 0,
        },
      ],
    };
  }

  if (partNo === 2) {
    return {
      partNo: 2,
      title: "Ngôn ngữ – Văn học",
      deadline,
      passages: [
        {
          id: 701,
          title: null,
          content:
            "Buổi sớm trên triền đồi ven sông luôn bắt đầu bằng một sự tĩnh lặng rất khẽ. Khi những dải sương mỏng còn vương trên ngọn cỏ, ánh nắng đầu ngày đã lách qua tán lá, rải xuống mặt đất từng vệt sáng ấm áp.\n\nGiữa nhịp sống hiện đại hối hả, chỉ cần dừng lại đôi chút bên một hàng cây xanh, ta mới nhận ra thiên nhiên không hề tách rời khỏi đời sống tinh thần.",
          numberFrom: 53,
          numberTo: 54,
        },
      ],
      questions: [
        {
          number: 51,
          questionId: 2001,
          type: "MCQ_4",
          subjectCode: "LITERATURE",
          stem: "Chọn một từ/ cụm từ mà nghĩa của nó **KHÔNG** cùng nhóm với các từ/ cụm từ còn lại.",
          options: [
            { label: "A", content: "Vồn vã" },
            { label: "B", content: "Đon đả" },
            { label: "C", content: "Niềm nở" },
            { label: "D", content: "Nhiệt tình" },
          ],
          passageId: null,
          chosen: null,
          filled: null,
          flagged: false,
          timeMs: 0,
        },
        {
          number: 52,
          questionId: 2002,
          type: "MCQ_4",
          subjectCode: "LITERATURE",
          stem: "Tác phẩm nào sau đây **KHÔNG** thuộc phong trào Thơ mới (1932 – 1945)?",
          options: [
            { label: "A", content: "Vội vàng (Xuân Diệu)" },
            { label: "B", content: "Tràng giang (Huy Cận)" },
            { label: "C", content: "Tây Tiến (Quang Dũng)" },
            { label: "D", content: "Đây thôn Vĩ Dạ (Hàn Mặc Tử)" },
          ],
          passageId: null,
          chosen: null,
          filled: null,
          flagged: false,
          timeMs: 0,
        },
        {
          number: 53,
          questionId: 2003,
          type: "MCQ_4",
          subjectCode: "LITERATURE",
          stem: "Theo đoạn trích, hình ảnh nào mở đầu cho buổi sớm trên triền đồi ven sông?",
          options: [
            { label: "A", content: "Những cơn gió mạnh thổi qua cánh đồng lúa chín." },
            { label: "B", content: "Sự tĩnh lặng rất khẽ cùng dải sương mỏng vương trên ngọn cỏ." },
            { label: "C", content: "Tiếng xe cộ tấp nập từ khu phố thị gần đó vọng lại." },
            { label: "D", content: "Cơn mưa rào bất chợt làm ướt đẫm tán lá rừng." },
          ],
          passageId: 701,
          chosen: null,
          filled: null,
          flagged: false,
          timeMs: 0,
        },
        {
          number: 54,
          questionId: 2004,
          type: "MCQ_4",
          subjectCode: "LITERATURE",
          stem: "Vai trò của thiên nhiên đối với đời sống tinh thần được nêu ra trong đoạn trích là gì?",
          options: [
            { label: "A", content: "Giúp con người tìm thấy điểm tựa cân bằng và lắng nghe chính mình." },
            { label: "B", content: "Thúc đẩy con người đẩy nhanh tốc độ làm việc trong phố thị." },
            { label: "C", content: "Thay thế hoàn toàn các hoạt động giao tiếp xã hội." },
            { label: "D", content: "Tạo ra sự tách biệt giữa cảnh quan thiên nhiên và tâm hồn." },
          ],
          passageId: 701,
          chosen: null,
          filled: null,
          flagged: false,
          timeMs: 0,
        },
      ],
    };
  }

  return {
    partNo: 3,
    title: "Khoa học hoặc Tiếng Anh",
    deadline,
    passages: [],
    questions: [
      {
        number: 101,
        questionId: 3001,
        type: "MCQ_4",
        subjectCode: "PHYSICS",
        stem: "Một vật dao động điều hòa với chu kì $T = 2\\text{ s}$. Tần số góc $\\omega$ bằng:",
        options: [
          { label: "A", content: "$\\pi\\text{ rad/s}$" },
          { label: "B", content: "$2\\pi\\text{ rad/s}$" },
          { label: "C", content: "$0{,}5\\pi\\text{ rad/s}$" },
          { label: "D", content: "$4\\pi\\text{ rad/s}$" },
        ],
        passageId: null,
        chosen: null,
        filled: null,
        flagged: false,
        timeMs: 0,
      },
      {
        number: 102,
        questionId: 3002,
        type: "FILL_IN",
        subjectCode: "CHEMISTRY",
        stem: "Phân tử khối của $\\text{CaCO}_3$ bằng bao nhiêu?",
        options: null,
        passageId: null,
        chosen: null,
        filled: null,
        flagged: false,
        timeMs: 0,
      },
    ],
  };
}

export const examState = (
  attemptId: number,
  inProgress = false,
  partNo = 2,
  partPending = false,
): ExamState => {
  const parts = blueprints[0].parts.map((p) => {
    const status = !inProgress
      ? ("LOCKED" as const)
      : p.partNo < partNo
        ? ("LOCKED" as const)
        : p.partNo === partNo
          ? partPending
            ? ("PENDING" as const)
            : ("IN_PROGRESS" as const)
          : ("PENDING" as const);
    return {
      partNo: p.partNo,
      title: p.title,
      durationMinutes: p.durationMinutes,
      status,
      availableAt: null,
      startedAt: status === "IN_PROGRESS" ? new Date().toISOString() : null,
      deadline:
        status === "IN_PROGRESS"
          ? new Date(Date.now() + p.durationMinutes * 60_000).toISOString()
          : null,
      submittedAt: null,
      autoSubmitted: false,
      numberFrom: null,
      questionCount: p.questionCount,
    };
  });
  const activePart = parts.find((p) => p.partNo === partNo);

  return {
    attemptId,
    blueprintCode: "HSA_FULL_2026",
    blueprintName: "Đề thi thử HSA Toàn phần 2026 — Chuẩn ma trận khảo thí",
    status: inProgress ? "IN_PROGRESS" : "SUBMITTED",
    currentPart: partNo,
    partCount: 3,
    breakSeconds: 120,
    serverTime: new Date().toISOString(),
    nextPartAutoStartAt:
      inProgress && partPending && partNo > 1 ? new Date(Date.now() + 120_000).toISOString() : null,
    parts,
    part3Options:
      inProgress && partPending && partNo === 3 ? blueprints[0].parts[2].options : null,
    current:
      inProgress && !partPending && activePart?.deadline
        ? mockCurrentPart(partNo, activePart.deadline)
        : null,
  };
};

const mcq = (
  number: number,
  partNo: number,
  subjectCode: string,
  stem: string,
  options: string[],
  correctOption: string,
  chosen: string | null,
  extra: Partial<ReviewQuestion> = {},
): ReviewQuestion => ({
  number,
  partNo,
  questionId: 1000 + number,
  type: "MCQ_4",
  subjectCode,
  stem,
  options: options.map((content, i) => ({ label: "ABCD"[i], content })),
  passageId: null,
  passageTitle: null,
  passageContent: null,
  chosen,
  filled: null,
  correctOption,
  answerValue: null,
  solution: null,
  correct: chosen === correctOption,
  answered: chosen != null,
  flagged: false,
  timeMs: 60_000 + number * 1500,
  ...extra,
});

export const review: ReviewQuestion[] = [
  ...Array.from({ length: 50 }, (_, i) => {
    const n = i + 1;
    if (n === 12)
      return mcq(
        12,
        1,
        "MATH",
        "Tìm số nghiệm nguyên của bất phương trình:\n\n$$\\log_2 (x^2 - 3x) \\le 2$$",
        ["2 nghiệm", "3 nghiệm", "4 nghiệm", "Vô số nghiệm"],
        "C",
        "B",
        {
          flagged: true,
          timeMs: 102_000,
          solution:
            "**Bước 1: Điều kiện xác định.** $x^2 - 3x > 0 \\Leftrightarrow x < 0$ hoặc $x > 3$.\n\n**Bước 2:** $\\log_2(x^2-3x) \\le 2 \\Leftrightarrow x^2 - 3x \\le 4 \\Leftrightarrow -1 \\le x \\le 4$.\n\n**Bước 3:** Kết hợp: $x \\in [-1; 0) \\cup (3; 4]$. Nghiệm nguyên: $-1$ và $4$… (minh họa dữ liệu giả).",
        },
      );
    if (n === 13)
      return {
        ...mcq(
          13,
          1,
          "MATH",
          "Cho khối chóp $S.ABC$ có đáy là tam giác vuông cân tại $B$, $AB = BC = 2a$. Tính thể tích khối chóp theo $a^3$ (làm tròn đến một chữ số thập phân).",
          [],
          "",
          null,
        ),
        type: "FILL_IN" as const,
        options: null,
        correctOption: null,
        filled: "1,5",
        answerValue: "3/2",
        correct: true,
        answered: true,
        solution: "Thể tích $V = \\frac{1}{3} S_{ABC} \\cdot SA = 1{,}5a^3$.",
      };
    if (n >= 14 && n <= 16)
      return mcq(
        n,
        1,
        "MATH",
        n === 14
          ? "Dựa vào dữ liệu trên, hãy xác định thời điểm trong ngày mà hàm lượng oxy hòa tan nhỏ nhất?"
          : `Câu chùm ${n} (dữ liệu giả).`,
        ["t = 8 giờ sáng", "t = 2 giờ sáng", "t = 14 giờ chiều", "t = 20 giờ tối"],
        "B",
        "B",
        {
          passageId: 7,
          passageTitle: "Ngữ liệu chung cho câu hỏi từ 14 đến 16",
          passageContent:
            "Một hồ nuôi tôm công nghệ cao ở Bến Tre tiến hành đo lượng oxy hòa tan (DO) liên tục trong 24 giờ. Hàm lượng DO được xấp xỉ bởi hàm số $y = 5{,}5 + 2{,}5\\sin\\left(\\frac{\\pi}{12}(t - 8)\\right)$ (mg/L).",
        },
      );
    const wrong = [3, 7, 18, 22, 25, 28, 31, 33, 37, 39, 42, 45, 47, 49].includes(n);
    const blank = [20, 44].includes(n);
    return mcq(
      n,
      1,
      "MATH",
      `Nội dung câu ${n} (dữ liệu giả).`,
      ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      "A",
      blank ? null : wrong ? "C" : "A",
      { flagged: [19, 25, 40].includes(n) },
    );
  }),
  ...Array.from({ length: 6 }, (_, i) =>
    mcq(
      51 + i,
      2,
      "LITERATURE",
      `Câu ${51 + i} phần Văn học (dữ liệu giả).`,
      ["A", "B", "C", "D"],
      "A",
      i % 3 === 0 ? "B" : "A",
    ),
  ),
  ...Array.from({ length: 6 }, (_, i) =>
    mcq(
      101 + i,
      3,
      "PHYSICS",
      `Câu ${101 + i} phần Khoa học (dữ liệu giả).`,
      ["A", "B", "C", "D"],
      "D",
      i % 2 === 0 ? "D" : null,
    ),
  ),
];
