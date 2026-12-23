import { expect, test, type Page } from "@playwright/test";

/** AI phan tich de thi -> ma tran nhap tren du lieu gia (MSW) — kich ban trong src/mocks/handlers/blueprint-ai.ts. */

test.use({ viewport: { width: 1440, height: 1000 } });
const shot = (page: Page, name: string) =>
  process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: false }) : null;

test("tải đề → AI lập bảng kê → sửa → lưu ma trận (Không dùng) → tách câu vào ngân hàng", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const nesting: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && /cannot be a descendant of|cannot contain a nested/.test(m.text()))
      nesting.push(m.text());
  });
  await page.goto("/dang-nhap");
  await page.evaluate(() => {
    ["mock:aigen-db", "mock:admin-db", "mock:blueprint-ai-db"].forEach((k) => localStorage.removeItem(k));
  });
  await page.getByLabel("Email hoặc số điện thoại").fill("admin@hsa.test");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Matkhau1");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await page.waitForURL(/\/admin/);

  await page.goto("/admin/ma-tran-de");
  await page.getByRole("button", { name: "Tạo từ đề thi" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Tạo ma trận từ đề thi")).toBeVisible();
  const docSelect = dialog.getByLabel("Đề thi (PDF hoặc ảnh)");
  await expect(docSelect.locator("option").nth(1)).toBeAttached();
  await docSelect.selectOption({ index: 1 });
  await dialog.getByLabel("Mã ma trận gợi ý").fill("hsa thu 01");
  await expect(dialog.getByLabel("Mã ma trận gợi ý")).toHaveValue("HSA_THU_01");
  await expect(dialog.getByText(/^~\$/)).toBeVisible();
  await shot(page, "bp-01-dialog");
  await dialog.getByRole("button", { name: "Phân tích đề" }).click();

  await page.waitForURL(/\/admin\/ma-tran-de\/ban-nhap\/\d+/);
  await expect(page.getByText("AI đang đọc đề và lập bảng kê từng câu…")).toBeVisible();
  await expect(page.getByText(/Bảng kê từng câu \(31\)/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Phần 1 thiếu câu 9", { exact: false })).toBeVisible();
  await expect(page.getByText("Phần 3 chưa đọc được thời lượng", { exact: false })).toBeVisible();
  await shot(page, "bp-02-review");

  // loc cau can xem lai -> chi con cau tin cay thap / bi canh bao
  await page.getByRole("switch", { name: "Chỉ câu cần xem lại" }).click();
  await expect(page.getByLabel("Môn câu 4")).toBeVisible();
  await expect(page.getByLabel("Môn câu 1")).toHaveCount(0);
  await page.getByRole("switch", { name: "Chỉ câu cần xem lại" }).click();

  // sua cau 32 (dang khac) thanh trac nghiem -> sinh hoc phan 3 thanh 4 cau
  await page.getByLabel("Loại câu 32").selectOption("MCQ_4");
  await expect(page.getByRole("button", { name: "Mở trong trình soạn ma trận" })).toBeDisabled();
  await page.getByRole("button", { name: "Lưu & tính lại" }).click();
  await expect(page.getByText("Đã tính lại ma trận")).toBeVisible();
  await expect(page.getByText(/không tính vào ma trận/)).toHaveCount(0);

  // bo muc do -> phan 1 con 2 dong
  await page.getByRole("switch", { name: "Bỏ mức độ" }).click();
  await expect(page.getByText("Toán · Trắc nghiệm", { exact: true })).toBeVisible();

  // tach cau vao ngan hang
  await page.getByRole("button", { name: "Tách câu vào ngân hàng" }).click();
  const split = page.getByRole("dialog");
  await expect(split.getByText(/Toán.*9 câu/)).toBeVisible();
  await expect(split.getByRole("button", { name: "Tách câu" })).toBeDisabled();
  for (const label of ["Văn", "Vật lí", "Hóa học", "Sinh học"]) {
    await split.getByRole("checkbox", { name: new RegExp(label) }).uncheck();
  }
  await split
    .getByRole("button", { name: /Chọn chuyên đề/ })
    .first()
    .click();
  await page.getByRole("listbox").getByRole("option").first().click();
  await page.getByRole("button", { name: "Xong" }).click();
  await split.getByRole("button", { name: "Tách câu" }).click();
  await expect(split.getByText(/Đã xếp hàng 1 yêu cầu/)).toBeVisible();
  await shot(page, "bp-03-split");
  await split.getByRole("button", { name: "Đóng", exact: true }).last().click();

  // mo trinh soan da dien san -> luu
  await page.getByRole("button", { name: "Mở trong trình soạn ma trận" }).click();
  await page.waitForURL(/\/admin\/ma-tran-de\/moi\?draft=\d+/);
  await expect(page.getByText(/Đã điền sẵn từ bản nháp AI/)).toBeVisible();
  await expect(page.getByRole("textbox", { name: /^Mã/ })).toHaveValue("HSA_THU_01");
  await shot(page, "bp-04-editor");
  await page.getByRole("button", { name: "Lưu ma trận" }).click();
  await page.waitForURL(/\/admin\/ma-tran-de\/\d+$/);
  await page.goto("/admin/ma-tran-de");
  const card = page.locator("article", { hasText: "HSA_THU_01" });
  await expect(card).toBeVisible();
  await expect(card.getByText("Tạm tắt")).toBeVisible();
  await expect(page.getByText(/Bản nháp từ AI/)).toHaveCount(0);

  // tu the ma tran quay ve de goc -> van tach cau vao ngan hang duoc sau khi da luu
  await card.getByRole("link", { name: "Đề gốc" }).click();
  await expect(page.getByText(/Bản nháp đã được lưu thành ma trận/)).toBeVisible();
  await page.getByRole("button", { name: "Tách câu vào ngân hàng" }).click();
  await expect(page.getByRole("dialog").getByText(/Toán.*9 câu/)).toBeVisible();
  await shot(page, "bp-05-list");
  expect(nesting).toEqual([]);
});
