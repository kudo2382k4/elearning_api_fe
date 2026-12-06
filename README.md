# hsa-fe

Frontend cho nền tảng ôn thi HSA (ĐGNL ĐHQG Hà Nội). Backend: `../elearning-api` (nhánh `feature/auth`).

Công nghệ: Next.js 16 (App Router, Turbopack) + React 19 + TypeScript, Tailwind CSS v4 + shadcn/ui (Radix),
TanStack Query, Zustand, React Hook Form + Zod, MSW (dữ liệu giả), Vitest + Testing Library, Playwright.

## Chạy

```bash
pnpm install
pnpm dev          # http://localhost:3000, gọi backend tại BACKEND_URL (mặc định http://localhost:8080)
pnpm dev:mock     # chạy không cần backend, dùng dữ liệu giả trong src/mocks/handlers.ts
pnpm test         # unit test
pnpm lint && pnpm typecheck
pnpm build && pnpm start
pnpm gen:api      # sinh kiểu TypeScript từ OpenAPI của backend (backend phải đang chạy)
```

Biến môi trường: xem `.env.example` (tạo `.env.local` nếu cần đổi).

Chạy local chưa cấu hình Gmail ở backend: đặt `hsa.auth.log-codes: true` trong `application-local.yaml`
để mã OTP và liên kết đặt lại mật khẩu in ra log backend.

## Kết nối backend

- Trình duyệt chỉ gọi cùng nguồn: `next.config.ts` chuyển tiếp `/api/v1/*` sang Spring Boot → không cần CORS.
- **BFF cho phiên đăng nhập** (`src/app/api/auth/*`): `login`, `verify-email`, `refresh`, `logout` gọi backend
  phía server, cất **refresh token vào cookie httpOnly** `hsa_rt` (SameSite=Strict), trình duyệt chỉ nhận
  access token (giữ trong bộ nhớ, không localStorage).
- Gặp 401 → tự làm mới token một lần rồi gọi lại; thất bại thì về trang đăng nhập.
- `src/proxy.ts` chuyển hướng sớm về `/dang-nhap` khi chưa có cookie; quyền thật do backend kiểm tra.

## Luồng tài khoản

| Màn                        | Đường dẫn                   | API                                                               |
| -------------------------- | --------------------------- | ----------------------------------------------------------------- |
| Đăng nhập (email hoặc SĐT) | `/dang-nhap`                | `POST /api/auth/login`                                            |
| Đăng ký                    | `/dang-ky`                  | `POST /api/v1/users` (gửi OTP)                                    |
| Xác thực email (OTP 6 số)  | `/xac-thuc-email`           | `POST /api/auth/verify-email`, `/api/v1/auth/resend-verification` |
| Quên mật khẩu              | `/quen-mat-khau`            | `POST /api/v1/auth/forgot-password`                               |
| Đặt lại mật khẩu           | `/dat-lai-mat-khau?token=…` | `/api/v1/auth/reset-password/check`, `/reset-password`            |
| Hoàn thiện hồ sơ (2 bước)  | `/hoan-thien-ho-so`         | `GET/PATCH /api/v1/profile/study`, `/profile/onboarding/complete  | skip` |
| Đổi mật khẩu (hộp thoại)   | `/ho-so`                    | `POST /api/v1/auth/change-password`                               |

Sau đăng nhập: admin → `/admin`; học sinh chưa hoàn thiện hồ sơ → `/hoan-thien-ho-so`; còn lại → trang
định vào trước đó (`?next=`, chỉ nhận đường dẫn nội bộ) hoặc `/bang-dieu-khien`.

Nút “Tiếp tục với Google/Facebook” đang chỉ báo “sắp ra mắt” — cần tạo OAuth client trước khi làm thật.

## Cấu trúc

```
src/
├── app/                    Routing — page/layout mỏng, gọi sang features/
│   ├── (auth)/             Đăng nhập, đăng ký, xác thực email, quên / đặt lại mật khẩu
│   ├── (onboarding)/       Hoàn thiện hồ sơ (cần đăng nhập, toàn màn hình)
│   ├── (student)/          KHU HỌC SINH — sidebar + bottom nav, chặn chưa onboarding
│   ├── (exam)/phong-thi/   PHÒNG THI — layout toàn màn hình (chưa làm)
│   ├── admin/              KHU QUẢN TRỊ — chỉ ADMIN
│   └── api/auth/           BFF phiên đăng nhập
├── features/<module>/      Nghiệp vụ theo module backend, dùng chung cho cả 2 khu
│   ├── api/  components/ (components/admin/ = chỉ khu quản trị)  hooks/  schemas/  stores/  types/
│   ├── auth/               form đăng nhập/đăng ký/OTP/mật khẩu, chính sách mật khẩu
│   └── account/            hồ sơ, onboarding
├── components/             UI dùng chung: ui/ (shadcn), common/, question/, charts/, layout/{student,admin,exam}
├── config/                 menu, 34 tỉnh/thành (từ 12/6/2025), môn khoa học, mốc điểm
├── lib/                    api/ (axios + lỗi), auth/ (token, refresh), server/ (chỉ chạy server), utils/
└── mocks/                  MSW handlers
```

Các file `.gitkeep` chỉ để giữ thư mục trống, xoá khi thư mục đã có file thật.

## Quy ước

- Một app, hai khu: học sinh `(student)`, quản trị `admin`, phòng thi `(exam)`; Next tự tách code theo route.
- Trang sau `AuthGate` khai báo `export const instant = false` (nội dung chỉ có sau khi khôi phục phiên trên trình duyệt).
- Chính sách mật khẩu khớp backend: 8–72 ký tự, chữ hoa, chữ thường, chữ số hoặc ký tự đặc biệt.
- Tên route tiếng Việt không dấu, tên code tiếng Anh.
