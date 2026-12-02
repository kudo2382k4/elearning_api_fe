# hsa-fe

Frontend cho nền tảng ôn thi HSA (ĐGNL ĐHQG Hà Nội). Backend: `../elearning-api`.

Công nghệ dự kiến: Next.js (App Router) + React + TypeScript, Tailwind CSS + shadcn/ui,
TanStack Query, Zustand, React Hook Form + Zod, KaTeX, Recharts, MSW, Vitest, Playwright.

> Hiện mới có cấu trúc thư mục, chưa có code. Các file `.gitkeep` chỉ để git giữ thư mục trống,
> xoá đi khi thư mục đã có file thật.

## Cấu trúc

```
hsa-fe/
├── public/                 Ảnh, icon tĩnh
├── docs/ui-prompts/        Các file prompt UI/UX (phòng thi, khu học sinh, luyện tập, quản trị)
├── e2e/                    Test end-to-end (Playwright)
└── src/
    ├── app/                Routing (App Router) — chỉ chứa page/layout mỏng, gọi sang features/
    │   ├── (auth)/         Đăng nhập, đăng ký, quên mật khẩu — layout tối giản
    │   ├── (student)/      KHU HỌC SINH — layout sidebar + bottom nav
    │   │   ├── bang-dieu-khien/        Tổng quan, gợi ý ôn tập
    │   │   ├── kien-thuc/              Môn → chủ đề → bài học
    │   │   ├── luyen-tap/              Tạo phiên, làm bài, kết quả, lịch sử
    │   │   ├── so-tay-cau-sai/         Sổ tay câu sai
    │   │   ├── nang-luc/               Hồ sơ năng lực theo chủ đề
    │   │   ├── thi-thu/                Chọn đề, lịch sử, kết quả bài thi
    │   │   └── ho-so/                  Hồ sơ cá nhân
    │   ├── (exam)/phong-thi/[attemptId]/  PHÒNG THI — layout toàn màn hình, giống thi thật
    │   ├── admin/          KHU QUẢN TRỊ — layout riêng, chỉ ROLE_ADMIN
    │   │   ├── cau-hoi/                Ngân hàng câu hỏi (danh sách, tạo, sửa, phiên bản)
    │   │   ├── duyet-cau-hoi/          Hàng chờ duyệt
    │   │   ├── ngu-lieu/               Ngữ liệu (passage)
    │   │   ├── kien-thuc/              Môn / chủ đề / bài học
    │   │   └── ma-tran-de/             Ma trận đề (blueprint)
    │   └── api/auth/       BFF: login / refresh / logout (refresh token trong cookie httpOnly)
    │
    ├── features/           Nghiệp vụ, chia theo module backend — DÙNG CHUNG cho cả 2 khu
    │   ├── auth/  account/  content/  questionbank/  exam/  practice/  wrong-book/  ability/
    │   │   ├── api/        Hàm gọi API + query/mutation hooks (TanStack Query)
    │   │   ├── components/ UI của module; components/admin/ = UI chỉ dùng ở khu quản trị
    │   │   ├── hooks/      Hook riêng của module
    │   │   ├── schemas/    Zod schema cho form
    │   │   ├── stores/     State client (vd: trạng thái phòng thi, phiên luyện tập)
    │   │   └── types/      Kiểu dữ liệu (DTO)
    │
    ├── components/         UI dùng chung, không gắn nghiệp vụ
    │   ├── ui/             shadcn/ui (button, input, dialog…)
    │   ├── common/         Empty state, page header, stat card…
    │   ├── question/       Hiển thị câu hỏi: markdown + công thức + ảnh, đáp án, điền số
    │   ├── charts/         Biểu đồ
    │   └── layout/         student/ · admin/ · exam/ — khung trang cho từng khu
    │
    ├── lib/                Hạ tầng
    │   ├── api/            HTTP client, xử lý lỗi, kiểu sinh từ OpenAPI
    │   ├── auth/           Lưu access token, refresh phiên
    │   ├── server/         Code chỉ chạy phía server (BFF, cookie)
    │   └── utils/          Format số/ngày, chuẩn hoá đáp án điền số…
    ├── hooks/              Hook dùng chung
    ├── stores/             Store toàn cục
    ├── config/             Menu điều hướng, hằng số (môn học, phần thi)
    ├── types/              Kiểu dùng chung
    ├── styles/             CSS bổ sung (theme phòng thi…)
    ├── mocks/              MSW: handlers/ + fixtures/ để chạy FE không cần backend
    └── test/               Cấu hình test
```

## Quy ước

- **Một app, hai khu.** Học sinh ở `(student)`, quản trị ở `admin`, phòng thi ở `(exam)`; mỗi khu có layout
  và kiểm tra quyền riêng. Next.js tự tách code theo route nên học sinh không tải code admin.
  Quyền thật sự do backend kiểm soát.
- `app/` chỉ ghép trang; logic nằm trong `features/`.
- Module này không import thẳng vào bên trong module khác — dùng qua `components/`, `lib/` hoặc type chung.
- Tên route tiếng Việt không dấu (`luyen-tap`, `thi-thu`), tên code tiếng Anh.
