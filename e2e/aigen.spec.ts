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

test("duyệt câu: giữ câu bị loại, sửa, sinh lại, đối chiếu nguồn rồi lưu vào ngân hàng", async ({ page }) => {
  test.setTimeout(90_000);
  await loginAdmin(page);
  await page.goto("/admin/ai/yeu-cau/1");
  await expect(page.getByText(/chưa vào ngân hàng/)).toBeVisible();

  // giu cau bi loai: phai xac nhan da xem ly do
  // co dinh the theo id (trang thai cau doi sau khi sua / sinh lai)
  const pin = async (text: string) => {
    const id = await page
      .getByRole("article")
      .filter({ hasText: text })
      .first()
      .getAttribute("aria-labelledby");
    return page.locator(`article[aria-labelledby="${id}"]`);
  };
  const verify = await pin("Nghi sai đáp án");
  await verify.getByRole("button", { name: "Giữ" }).click();
  await page.getByRole("button", { name: "Đã xem, vẫn giữ" }).click();
  await expect(verify.getByText("Đã giữ")).toBeVisible();

  // sua cau khong khop nguon: doi chieu trang truoc, roi sua dap an
  const source = await pin("Không khớp nguồn");
  await source.getByRole("button", { name: /Đối chiếu trang/ }).click();
  await expect(page.getByRole("dialog").getByText("Không tìm thấy nguyên văn đoạn trích")).toBeVisible();
  await page.keyboard.press("Escape");
  await source.getByRole("button", { name: "Sửa" }).click();
  await source.getByLabel("Đoạn trích nguồn (nguyên văn)").fill("");
  await source.getByRole("button", { name: "Lưu câu" }).click();
  await expect(source.getByText("Đã sửa", { exact: true })).toBeVisible();
  await expect(source.getByRole("button", { name: "So với bản AI gốc" })).toBeVisible();

  // sinh lai cau trung
  const dup = await pin("Trùng câu đã có");
  await dup.getByRole("button", { name: "Sinh lại" }).click();
  await page.getByLabel("Yêu cầu thêm (không bắt buộc)").fill("đổi số liệu");
  await page.getByRole("dialog").getByRole("button", { name: "Sinh lại" }).click();
  await expect(dup.getByText("AI đang sinh lại câu này…")).toBeVisible();
  await expect(dup.getByText("AI đang sinh lại câu này…")).toBeHidden({ timeout: 15_000 });
  await expect(dup.getByText(/Đã sinh lại theo yêu cầu: đổi số liệu/)).toBeVisible();

  // luu cac cau da duyet
  await page.getByRole("button", { name: /Lưu 2 câu đã duyệt vào ngân hàng/ }).click();
  await expect(verify.getByRole("link", { name: /Mở câu #\d+/ })).toBeVisible();
  await expect(source.getByRole("link", { name: /Mở câu #\d+/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Lưu 0 câu/ })).toBeDisabled();
});

test("tạo yêu cầu: tài liệu dài bắt buộc chọn khoảng trang", async ({ page }) => {
  await loginAdmin(page);
  // tai lieu 64 trang: bat buoc chon khoang trang <= 40
  await page.goto("/admin/ai/tao?documentId=6");
  await expect(page.getByLabel("Trang bắt đầu")).toHaveValue("1");
  await page.getByLabel("Trang kết thúc").fill("50");
  await expect(page.getByText(/tối đa 40 trang/).first()).toBeVisible();
});

test("tải đề thi tổng hợp (nhiều môn) → lọc → tạo yêu cầu chọn môn trong đề", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/dang-nhap");
  await page.evaluate(() => localStorage.removeItem("mock:aigen-db"));
  await loginAdmin(page);

  await page.goto("/admin/ai/tai-lieu");
  await page.getByRole("button", { name: "Tải tài liệu" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Chọn tệp tài liệu").setInputFiles({
    name: "De luyen HSA 150 cau.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(1_200_000, 32)]),
  });
  await dialog.getByLabel("Môn học").selectOption({ label: "Đề thi tổng hợp (nhiều môn)" });
  await expect(dialog.getByText(/Dùng cho đề có nhiều môn/)).toBeVisible();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Tải lên" }).click();
  const row = page.getByRole("row", { name: /De luyen HSA 150 cau/ });
  await expect(row.getByText("Đề tổng hợp")).toBeVisible();

  // loc chi de tong hop
  await page.getByLabel("Lọc theo môn").selectOption({ label: "Đề thi tổng hợp" });
  await expect(page).toHaveURL(/subjectId=MIXED/);
  await expect(page.locator("tbody tr")).toHaveCount(1);

  // tao yeu cau: phai chon mon truoc khi chon chuyen de
  await row.getByRole("link", { name: "Sinh câu hỏi" }).click();
  await expect(page.getByText("Đề tổng hợp: chọn môn cần lấy câu trước")).toBeVisible();
  await page.getByLabel("Môn trong đề tổng hợp").selectOption({ label: "Toán học và Xử lí số liệu" });
  await page.getByRole("button", { name: "Chọn chuyên đề" }).click();
  await page.getByRole("option", { name: "Khảo sát hàm số" }).click();
  await page.getByRole("button", { name: "Xong" }).click();
  await page.getByLabel("Số câu").fill("5");
  await expect(page.getByText(/USD/)).toBeVisible();
  await page.getByRole("button", { name: "Bắt đầu sinh câu hỏi" }).click();
  await expect(page).toHaveURL(/\/admin\/ai\/yeu-cau\/\d+$/);
});
