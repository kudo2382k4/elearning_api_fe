import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookmarkX,
  BookOpen,
  ChevronDown,
  ClipboardList,
  Flame,
  Lightbulb,
  Play,
  Target,
  Timer,
  TrendingUp,
  Star,
} from "lucide-react";
import { HeroIllustration } from "@/components/marketing/hero-illustration";
import { LandingHeader } from "@/components/marketing/landing-header";
import { SUBJECT_CODES, SUBJECT_META } from "@/config/subjects";

/** Trang gioi thieu (Server Component, prerender tinh cho SEO). */
export default function LandingPage() {
  return (
    <div className="relative min-h-dvh overflow-x-clip bg-gradient-to-b from-[#f5f8ff] via-[#eef3fe] to-[#e6eefc] text-slate-900">
      {/* vong trang tri goc trai tren */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -left-40 size-[420px] rounded-full border-[56px] border-blue-100/70"
      />
      <LandingHeader />

      <main>
        {/* ---------------- HERO ---------------- */}
        <section
          id="trang-chu"
          className="relative mx-auto max-w-[1280px] scroll-mt-24 px-4 pt-14 sm:px-6 lg:px-10 lg:pt-20"
        >
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="text-primary inline-flex items-center gap-2 rounded-full bg-blue-100/70 px-4 py-2 text-sm font-semibold">
                <Flame className="size-4 text-orange-500" aria-hidden /> Luyện thi Đánh giá năng lực ĐHQG Hà
                Nội
              </p>
              <h1 className="mt-6 text-[38px] leading-[1.1] font-extrabold tracking-tight sm:text-6xl lg:text-[68px]">
                Ôn đúng chỗ yếu,
                <br />
                <span className="text-[#1d5ae6]">
                  thi thử như{" "}
                  <span className="relative inline-block">
                    thật
                    <svg
                      aria-hidden
                      viewBox="0 0 140 14"
                      preserveAspectRatio="none"
                      className="absolute -bottom-2 left-0 h-3 w-full"
                    >
                      <path
                        d="M2 9 C 40 2, 100 2, 138 8"
                        fill="none"
                        stroke="#f5b800"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </span>
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-slate-600 sm:text-xl">
                Ngân hàng câu hỏi theo đề cương HSA, thi thử mô phỏng phòng thi, chấm điểm và phân tích chi
                tiết, giúp bạn tự tin chinh phục kỳ thi.
              </p>
              <div className="mt-9 flex flex-wrap gap-4">
                <Link
                  href="/dang-ky"
                  className="bg-primary inline-flex h-14 items-center gap-3 rounded-full px-8 text-lg font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-[#0a3fa8]"
                >
                  <Play className="size-4 fill-current" aria-hidden /> Bắt đầu luyện thi ngay
                  <ArrowRight className="size-5" aria-hidden />
                </Link>
                <a
                  href="#luyen-thi"
                  className="inline-flex h-14 items-center gap-3 rounded-full border border-blue-100 bg-white px-8 text-lg font-semibold text-slate-800 shadow-sm transition hover:border-blue-200"
                >
                  <BarChart3 className="text-primary size-5" aria-hidden /> Xem tính năng
                </a>
              </div>
            </div>
            <HeroIllustration className="mx-auto w-full max-w-[520px]" />
          </div>

          <ul className="mt-16 grid gap-5 md:grid-cols-3">
            <HighlightCard
              icon={Target}
              iconClass="bg-blue-100/70 text-[#1d5ae6]"
              title="Thi thử như thật"
              text="Bám sát cấu trúc đề thi HSA: 3 phần, 150 câu, đồng hồ từng phần và giao diện phòng thi."
            />
            <HighlightCard
              icon={TrendingUp}
              iconClass="bg-violet-100 text-violet-600"
              title="Luyện tập thông minh"
              text="Phân tích kết quả, nhận diện điểm yếu theo chuyên đề và gợi ý ôn tập cá nhân hóa."
            />
            <HighlightCard
              icon={Star}
              iconClass="bg-emerald-100 text-emerald-600"
              title="Biến mình xuất sắc hơn"
              text="Từng bước cải thiện với sổ câu sai và lộ trình ôn tập theo năng lực của chính bạn."
            />
          </ul>

          <div className="flex justify-center py-12">
            <a
              href="#luyen-thi"
              aria-label="Xem thêm"
              className="flex size-14 items-center justify-center rounded-full bg-white text-[#1d5ae6] shadow-md transition hover:translate-y-0.5"
            >
              <ChevronDown className="size-6" aria-hidden />
            </a>
          </div>
        </section>

        {/* ---------------- LUYEN THI ---------------- */}
        <Section
          id="luyen-thi"
          eyebrow="Luyện thi"
          title="Ba cách luyện, một mục tiêu"
          lead="Chọn cách ôn phù hợp với từng giai đoạn: học kỹ từng chuyên đề, làm đề như thi thật, rồi quay lại sửa lỗi sai."
        >
          <ul className="grid gap-5 md:grid-cols-3">
            <FeatureCard
              icon={Lightbulb}
              title="Luyện theo chuyên đề"
              points={[
                "Chế độ Học: chấm ngay, xem lời giải sau mỗi câu",
                "Chế độ Tính giờ: làm như thi, xem đáp án khi nộp",
                "Ưu tiên câu bạn chưa làm bao giờ",
              ]}
            />
            <FeatureCard
              icon={Timer}
              title="Thi thử mô phỏng"
              points={[
                "Đủ 3 phần, 150 câu theo ma trận đề HSA",
                "Đồng hồ từng phần, hết giờ tự nộp",
                "Xem lại bài làm như tờ đề giấy, có lời giải",
              ]}
            />
            <FeatureCard
              icon={BookmarkX}
              title="Sổ câu sai tự động"
              points={[
                "Câu làm sai tự vào sổ, không phải ghi chép",
                "Đúng 2 lần liên tiếp thì đánh dấu đã thuộc",
                "Ôn lại theo môn, câu sai nhiều được ưu tiên",
              ]}
            />
          </ul>
        </Section>

        {/* ---------------- THONG KE ---------------- */}
        <Section
          id="thong-ke"
          eyebrow="Thống kê"
          title="Biết rõ mình đang ở đâu"
          lead="Mỗi câu bạn làm đều được tính vào bản đồ năng lực theo từng chuyên đề, để biết nên ôn gì tiếp theo."
        >
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <ul className="space-y-4">
              {[
                {
                  icon: BarChart3,
                  t: "Bản đồ năng lực",
                  d: "Mức Yếu, Cần củng cố, Khá, Vững cho từng chuyên đề của 8 môn.",
                },
                {
                  icon: Target,
                  t: "Gợi ý ôn tập mỗi ngày",
                  d: "Hệ thống chọn chuyên đề cần ôn nhất và tạo sẵn lượt luyện phù hợp.",
                },
                {
                  icon: TrendingUp,
                  t: "Theo dõi tiến bộ",
                  d: "Chuỗi ngày học, số câu đã làm và kết quả các lần thi thử.",
                },
              ].map(({ icon: Icon, t, d }) => (
                <li key={t} className="flex gap-4 rounded-2xl bg-white/80 p-5 shadow-sm">
                  <span className="text-primary flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-100/70">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-semibold">{t}</h3>
                    <p className="mt-1 text-[15px] text-slate-600">{d}</p>
                  </div>
                </li>
              ))}
            </ul>
            {/* minh hoa thang muc nang luc (khong phai so lieu that) */}
            <div className="rounded-3xl bg-white p-6 shadow-lg shadow-blue-900/5" aria-hidden>
              <p className="text-sm font-semibold text-slate-500">Ví dụ bản đồ năng lực · Toán học</p>
              <ul className="mt-4 space-y-3">
                {[
                  {
                    name: "Khảo sát hàm số",
                    level: "Vững",
                    w: "88%",
                    c: "bg-emerald-500",
                    chip: "bg-emerald-50 text-emerald-700",
                  },
                  {
                    name: "Logarit và phương trình mũ",
                    level: "Khá",
                    w: "68%",
                    c: "bg-blue-500",
                    chip: "bg-blue-50 text-blue-700",
                  },
                  {
                    name: "Hình học không gian",
                    level: "Cần củng cố",
                    w: "46%",
                    c: "bg-amber-500",
                    chip: "bg-amber-50 text-amber-700",
                  },
                  {
                    name: "Xác suất cổ điển",
                    level: "Yếu",
                    w: "28%",
                    c: "bg-red-500",
                    chip: "bg-red-50 text-red-700",
                  },
                ].map((r) => (
                  <li key={r.name}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium">{r.name}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${r.chip}`}>
                        {r.level}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${r.c}`} style={{ width: r.w }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Section>

        {/* ---------------- TAI LIEU ---------------- */}
        <Section
          id="tai-lieu"
          eyebrow="Tài liệu"
          title="Kiến thức theo đúng đề cương"
          lead="Bài học được sắp theo cây chuyên đề của từng môn, đọc xong là luyện ngay câu hỏi của chính chuyên đề đó."
        >
          <div className="rounded-3xl bg-white/80 p-6 shadow-sm sm:p-8">
            <ul className="flex flex-wrap gap-3">
              {SUBJECT_CODES.map((code) => (
                <li
                  key={code}
                  className="flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-[15px] font-medium"
                >
                  <BookOpen className="text-primary size-4" aria-hidden />
                  {SUBJECT_META[code].name}
                </li>
              ))}
            </ul>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                {
                  icon: ClipboardList,
                  t: "Bài học ngắn gọn",
                  d: "Kiến thức cần nhớ, phương pháp và ví dụ có lời giải.",
                },
                {
                  icon: Lightbulb,
                  t: "Công thức hiển thị chuẩn",
                  d: "Toán, Lí, Hóa viết bằng công thức đẹp, dễ đọc trên điện thoại.",
                },
                {
                  icon: Play,
                  t: "Học xong luyện ngay",
                  d: "Mỗi chuyên đề có nút luyện tập câu hỏi đã được kiểm duyệt.",
                },
              ].map(({ icon: Icon, t, d }) => (
                <div key={t} className="rounded-2xl bg-[#f5f8ff] p-5">
                  <Icon className="text-primary size-5" aria-hidden />
                  <h3 className="mt-3 font-semibold">{t}</h3>
                  <p className="mt-1 text-sm text-slate-600">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* ---------------- HO TRO ---------------- */}
        <Section id="ho-tro" eyebrow="Hỗ trợ" title="Câu hỏi thường gặp">
          <div className="mx-auto max-w-3xl space-y-3">
            {[
              {
                q: "HSA là kỳ thi gì?",
                a: "HSA là kỳ thi Đánh giá năng lực học sinh THPT do Đại học Quốc gia Hà Nội tổ chức. Đề gồm 3 phần: Toán học và xử lí số liệu, Văn học – Ngôn ngữ, Khoa học hoặc Tiếng Anh.",
              },
              {
                q: "Tôi nên bắt đầu từ đâu?",
                a: "Sau khi đăng ký, bạn hoàn thiện hồ sơ học tập rồi làm một lượt luyện tập hoặc một đề thi thử. Hệ thống sẽ dựa vào kết quả để gợi ý chuyên đề cần ôn trước.",
              },
              {
                q: "Câu hỏi có lời giải không?",
                a: "Có. Mỗi câu hỏi đều có đáp án và lời giải chi tiết. Ở chế độ Học bạn xem ngay sau khi trả lời; ở chế độ Tính giờ và thi thử bạn xem sau khi nộp bài.",
              },
              {
                q: "Tôi có thể học trên điện thoại không?",
                a: "Được. Giao diện tự điều chỉnh cho điện thoại, máy tính bảng và máy tính, tiến độ được lưu theo tài khoản.",
              },
            ].map(({ q, a }) => (
              <details key={q} className="group rounded-2xl bg-white p-5 shadow-sm open:shadow-md">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {q}
                  <ChevronDown
                    className="size-5 shrink-0 text-slate-400 transition-transform group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{a}</p>
              </details>
            ))}
          </div>

          <div className="bg-primary mt-14 flex flex-col items-center gap-5 rounded-3xl px-6 py-12 text-center text-white sm:px-12">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Sẵn sàng bắt đầu?</h2>
            <p className="max-w-xl text-lg text-blue-100">
              Tạo tài khoản miễn phí và làm lượt luyện tập đầu tiên trong vài phút.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/dang-ky"
                className="text-primary inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 font-semibold transition hover:bg-blue-50"
              >
                Đăng ký miễn phí <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href="/dang-nhap"
                className="inline-flex h-12 items-center rounded-full border border-white/40 px-7 font-semibold transition hover:bg-white/10"
              >
                Tôi đã có tài khoản
              </Link>
            </div>
          </div>
        </Section>
      </main>

      <footer className="relative border-t border-blue-100 bg-white/60">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-10">
          <p>© HSA Prep · Luyện thi Đánh giá năng lực</p>
          <nav aria-label="Liên kết pháp lý" className="flex gap-5">
            <Link href="/dieu-khoan" className="hover:text-primary">
              Điều khoản sử dụng
            </Link>
            <Link href="/chinh-sach-bao-mat" className="hover:text-primary">
              Chính sách bảo mật
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function HighlightCard({
  icon: Icon,
  iconClass,
  title,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
  title: string;
  text: string;
}) {
  return (
    <li className="flex gap-5 rounded-3xl bg-white p-7 shadow-sm shadow-blue-900/5">
      <span className={`flex size-14 shrink-0 items-center justify-center rounded-full ${iconClass}`}>
        <Icon className="size-6" aria-hidden />
      </span>
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{text}</p>
      </div>
    </li>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  points,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  points: string[];
}) {
  return (
    <li className="rounded-3xl bg-white p-7 shadow-sm shadow-blue-900/5">
      <span className="text-primary flex size-12 items-center justify-center rounded-2xl bg-blue-100/70">
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="mt-5 text-lg font-bold">{title}</h3>
      <ul className="mt-3 space-y-2">
        {points.map((p) => (
          <li key={p} className="flex gap-2 text-[15px] text-slate-600">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#1d5ae6]" aria-hidden />
            {p}
          </li>
        ))}
      </ul>
    </li>
  );
}

function Section({
  id,
  eyebrow,
  title,
  lead,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  lead?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="mx-auto max-w-[1280px] scroll-mt-24 px-4 py-16 sm:px-6 lg:px-10"
    >
      <p className="text-primary text-sm font-semibold tracking-wider uppercase">{eyebrow}</p>
      <h2 id={`${id}-title`} className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
        {title}
      </h2>
      {lead && <p className="mt-3 mb-10 max-w-2xl text-lg text-slate-600">{lead}</p>}
      {!lead && <div className="mb-10" />}
      {children}
    </section>
  );
}
