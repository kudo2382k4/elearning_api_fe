import { NextResponse, type NextRequest } from "next/server";

/**
 * Chuyen huong som ve trang dang nhap khi chua co cookie phien (refresh token).
 * Day chi la lop tien loi cho UX; quyen that do backend kiem tra tren tung API.
 */
export function proxy(request: NextRequest) {
  // Che do du lieu gia (MSW): dang nhap gia khong dat cookie that -> bo qua kiem tra, AuthGate van chay
  if (process.env.NEXT_PUBLIC_API_MOCKING === "enabled") {
    return NextResponse.next();
  }
  if (!request.cookies.has("hsa_rt")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dang-nhap";
    url.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/bang-dieu-khien/:path*",
    "/kien-thuc/:path*",
    "/luyen-tap/:path*",
    "/so-tay-cau-sai/:path*",
    "/thi-thu/:path*",
    "/nang-luc/:path*",
    "/ho-so/:path*",
    "/phong-thi/:path*",
    "/hoan-thien-ho-so/:path*",
    "/admin/:path*",
  ],
};
