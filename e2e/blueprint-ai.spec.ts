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
  // de co dinh: moi tach Toan -> 9/30 cau vao ngan hang, chua lap duoc
  const panel = page.getByRole("region", { name: /Đề cố định/ });
  await expect(panel.getByRole("progressbar", { name: "Đã vào ngân hàng" })).toHaveAttribute(
    "aria-valuenow",
    "9",
  );
  await expect(panel.getByText(/Chưa có trong ngân hàng \(22\)/)).toBeVisible();
  await expect(panel.getByRole("button", { name: "Lắp đề cố định" })).toBeDisabled();

  // tach not cac mon con lai (giu ca 5 mon, moi mon chon 1 chuyen de)
  await page.getByRole("button", { name: "Tách câu vào ngân hàng" }).click();
  const split2 = page.getByRole("dialog");
  await expect(split2.getByText(/Toán.*9 câu/)).toBeVisible();
  for (const label of ["Văn", "Vật lí", "Hóa học", "Sinh học"]) {
    await split2.getByRole("checkbox", { name: new RegExp(label) }).check();
  }
  const pickers = split2.getByRole("button", { name: /^Chọn chuyên đề/ });
  while ((await pickers.count()) > 0) {
    await pickers.first().click();
    await page.getByRole("listbox").getByRole("option").first().click();
    await page.getByRole("button", { name: "Xong" }).click();
  }
  await split2.getByRole("button", { name: "Tách câu" }).click();
  await expect(split2.getByText(/Đã xếp hàng \d+ yêu cầu/)).toBeVisible();
  await split2.getByRole("button", { name: "Đóng", exact: true }).last().click();

  // du 30/30 nhung chua duyet het -> lap duoc, chua bat duoc
  await page.reload();
  await expect(panel.getByRole("progressbar", { name: "Đã vào ngân hàng" })).toHaveAttribute(
    "aria-valuenow",
    "31",
  );
  await panel.getByRole("button", { name: "Lắp đề cố định" }).click();
  await expect(panel.getByText("Đề cố định đã lắp nhưng chưa bật được:")).toBeVisible();
  await shot(page, "bp-06-fixed-pending");

  // bat trong trinh soan -> bi chan
  await page.goto("/admin/ma-tran-de");
  const card2 = page.locator("article", { hasText: "HSA_THU_01" });
  await expect(card2.getByText("Đề cố định")).toBeVisible();
  await card2.getByRole("link", { name: "Sửa" }).click();
  await expect(page.getByText(/học sinh nhận đúng các câu của đề gốc/)).toBeVisible();
  await page.getByRole("switch", { name: "Đang dùng" }).click();
  await page.getByRole("button", { name: "Lưu ma trận" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Chưa bật được đề cố định" })).toBeVisible();

  // admin duyet xong (mock: sau 5 giay) -> lap lai -> san sang -> bat duoc
  await page.waitForTimeout(5500);
  await page.goto("/admin/ma-tran-de");
  await card2.getByRole("link", { name: "Đề gốc" }).click();
  await expect(panel.getByRole("progressbar", { name: "Đã duyệt" })).toHaveAttribute("aria-valuenow", "31");
  await panel.getByRole("button", { name: "Lắp lại đề cố định" }).click();
  await expect(panel.getByText(/đã sẵn sàng/)).toBeVisible();
  await shot(page, "bp-07-fixed-ready");
  await page.goto("/admin/ma-tran-de");
  await card2.getByRole("link", { name: "Sửa" }).click();
  await page.getByRole("switch", { name: "Đang dùng" }).click();
  await page.getByRole("button", { name: "Lưu ma trận" }).click();
  await page.goto("/admin/ma-tran-de");
  await expect(card2.getByText("Đang dùng")).toBeVisible();
  await shot(page, "bp-05-list");
  expect(nesting).toEqual([]);
});
