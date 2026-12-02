import { expect, test } from "@playwright/test";

/** Chay voi du lieu gia (MSW) — xem kich ban trong src/mocks/handlers.ts. */

test("trang giới thiệu dẫn tới đăng nhập", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();
});

test("đăng nhập sai báo lỗi dưới ô mật khẩu", async ({ page }) => {
  await page.goto("/dang-nhap");
  await page.getByLabel("Email hoặc số điện thoại").fill("minh@example.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("sai");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.locator("form [role=alert]")).toContainText("không chính xác");
});

test("đăng nhập lần đầu -> hoàn thiện hồ sơ -> bỏ qua -> bảng điều khiển", async ({ page }) => {
  await page.goto("/dang-nhap");
  await page.getByLabel("Email hoặc số điện thoại").fill("minh@example.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Matkhau1");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("heading", { name: "Cho chúng tôi biết về bạn" })).toBeVisible();
  await page.getByRole("button", { name: "Bỏ qua, làm sau" }).click();
  await expect(page).toHaveURL(/bang-dieu-khien/);
});

test("tài khoản chưa xác thực -> nhập mã OTP", async ({ page }) => {
  await page.goto("/dang-nhap");
  await page.getByLabel("Email hoặc số điện thoại").fill("chua@example.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Matkhau1");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await expect(page.getByRole("heading", { name: "Xác thực email" })).toBeVisible();
  await page.getByRole("textbox", { name: "Chữ số thứ 1" }).click();
  await page.keyboard.type("123456");
  await expect(page).toHaveURL(/\/(hoan-thien-ho-so|bang-dieu-khien)$/);
});
