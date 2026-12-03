import { expect, test, type Page } from "@playwright/test";

/** AI sinh cau hoi tren du lieu gia (MSW) — kich ban trong src/mocks/handlers/aigen.ts. */

test.use({ viewport: { width: 1440, height: 1000 } });

async function loginAdmin(page: Page) {
  await page.goto("/dang-nhap");
  await page.evaluate(() => {
    localStorage.removeItem("mock:aigen-db");
    localStorage.removeItem("mock:admin-db");
  });
  await page.getByLabel("Email hoặc số điện thoại").fill("admin@hsa.test");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Matkhau1");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await page.waitForURL(/\/admin/);
}

test("tải tài liệu → tạo yêu cầu → theo dõi tiến độ tới khi hoàn tất", async ({ page }) => {
  test.setTimeout(120_000);
  await loginAdmin(page);

  // C8: tai tai lieu
  await page.goto("/admin/ai/tai-lieu");
  await page.getByRole("button", { name: "Tải tài liệu" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Chọn tệp tài liệu").setInputFiles({
    name: "De_cuong_Ham_so.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(1_500_000, 32)]),
  });
  await expect(dialog.getByLabel("Tên tài liệu")).toHaveValue("De cuong Ham so");
  await dialog.getByLabel("Môn học").selectOption({ label: "Toán học và Xử lí số liệu" });
  await expect(dialog.getByRole("button", { name: "Tải lên" })).toBeDisabled();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Tải lên" }).click();
  await expect(page.getByRole("cell", { name: /De_cuong_Ham_so\.pdf/ })).toBeVisible();

  // C9: tao yeu cau tu tai lieu vua tai
  await page
    .getByRole("row", { name: /De cuong Ham so/ })
    .getByRole("link", { name: "Sinh câu hỏi" })
    .click();
  await expect(page.getByRole("heading", { name: "Tạo yêu cầu sinh câu hỏi" })).toBeVisible();
  await page.getByRole("button", { name: "Chọn chuyên đề" }).click();
  await page.getByRole("option", { name: "Khảo sát hàm số" }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await page.getByLabel("Số câu").fill("5");
  await expect(page.getByText(/USD/)).toBeVisible();
  await page.getByRole("button", { name: "Bắt đầu sinh câu hỏi" }).click();

  // C11: tien do -> hoan tat
  await expect(page).toHaveURL(/\/admin\/ai\/yeu-cau\/\d+$/);
  await expect(page.getByRole("progressbar")).toBeVisible();
  await expect(page.getByText("Hoàn tất").first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole("article")).toHaveCount(5);
});

test("giữ lại câu nghi sai đáp án và lỗi khoảng trang", async ({ page }) => {
  await loginAdmin(page);
  await page.goto("/admin/ai/yeu-cau/1");
  const card = page.getByRole("article").filter({ hasText: "Nghi sai đáp án" }).first();
  await card.getByRole("button", { name: "Vẫn giữ câu này" }).click();
  await page.getByRole("button", { name: "Giữ lại câu" }).click();
  await expect(card.getByText("Admin đã giữ lại")).toBeVisible();
  await expect(card.getByRole("link", { name: /Mở câu #\d+/ })).toBeVisible();

  // tai lieu 64 trang: bat buoc chon khoang trang <= 40
  await page.goto("/admin/ai/tao?documentId=6");
  await expect(page.getByLabel("Trang bắt đầu")).toHaveValue("1");
  await page.getByLabel("Trang kết thúc").fill("50");
  await expect(page.getByText(/tối đa 40 trang/).first()).toBeVisible();
});
