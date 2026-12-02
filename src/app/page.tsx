import { ClipboardList, Gauge, PencilLine } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Trang gioi thieu (Server Component, prerender tinh cho SEO). */
export default function LandingPage() {
  const features = [
    {
      icon: ClipboardList,
      title: "Thi thử như thật",
      text: "3 phần, 150 câu, đồng hồ từng phần, tự nộp khi hết giờ.",
    },
    {
      icon: PencilLine,
      title: "Luyện tập thông minh",
      text: "Ưu tiên câu chưa làm, chấm ngay kèm lời giải, sổ câu sai tự động.",
    },
    {
      icon: Gauge,
      title: "Biết mình yếu chỗ nào",
      text: "Bản đồ năng lực theo chuyên đề và gợi ý ôn tập mỗi ngày.",
    },
  ];
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center gap-12 px-6 py-16">
      <section className="space-y-6 text-center">
        <p className="text-primary text-sm font-medium">Luyện thi Đánh giá năng lực ĐHQG Hà Nội</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Ôn đúng chỗ yếu, thi thử như thật</h1>
        <p className="text-muted-foreground mx-auto max-w-2xl">
          Ngân hàng câu hỏi theo đề cương HSA, thi thử mô phỏng phòng thi, chẩn đoán năng lực theo từng chuyên
          đề.
        </p>
        <div className="flex justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/dang-ky">Bắt đầu miễn phí</Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href="/dang-nhap">Đăng nhập</Link>
          </Button>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="border-border bg-card rounded-lg border p-5">
            <Icon className="text-primary size-6" />
            <h2 className="mt-3 font-semibold">{title}</h2>
            <p className="text-muted-foreground mt-1 text-sm">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
