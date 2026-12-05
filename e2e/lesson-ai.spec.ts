import { expect, test, type Page } from "@playwright/test";

/** AI soan bai theo khung tren du lieu gia (MSW) — kich ban trong src/mocks/handlers/lesson-ai.ts. */

test.use({ viewport: { width: 1440, height: 1000 } });
const shot = (page: Page, name: string) =>
  process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: false }) : null;

async function login(page: Page, email: string) {
  await page.goto("/dang-nhap");
  await page.getByLabel("Email hoặc số điện thoại").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("Matkhau1");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
}

test("soạn bằng AI → duyệt từng khối → xuất bản → học sinh xem theo khung", async ({ page }) => {
  test.setTimeout(180_000);
  // loi long the HTML (vd <div> trong <p>) lam hong hydration -> khong duoc xuat hien
  const nesting: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && /cannot be a descendant of|cannot contain a nested/.test(m.text()))
      nesting.push(m.text());
  });
  await page.goto("/dang-nhap");
  await page.evaluate(() => {
    ["mock:aigen-db", "mock:admin-db", "mock:lesson-ai-db", "mock:practice-db"].forEach((k) =>
      localStorage.removeItem(k),
    );
  });
  await login(page, "admin@hsa.test");
  await page.waitForURL(/\/admin/);

  // khu Kien thuc: thanh do phu + nut AI o cot bai hoc
  await page.goto("/admin/kien-thuc?mon=MATH&cd=34");
  await expect(page.getByText(/bài đã chuẩn khung/)).toBeVisible();
  await expect(page.getByText("Chưa chuẩn hóa").first()).toBeVisible();
  await shot(page, "01-kien-thuc");

  await page.getByRole("button", { name: "Soạn bằng AI" }).click();
  const dialog = page.getByRole("dialog");
  const pdf = await dialog
    .getByLabel("Tài liệu 1")
    .locator("option", { hasText: "trang", hasNotText: /scan/i })
    .first()
    .getAttribute("value");
  await dialog.getByLabel("Tài liệu 1").selectOption(pdf!);
  await dialog.getByLabel("Đến trang, tài liệu 1").fill("3");
  await expect(dialog.getByText(/^~\$/)).toBeVisible();
  await dialog.getByLabel("Ghi chú cho AI").fill("tập trung công thức đổi cơ số");
  await shot(page, "02-hop-thoai-soan");
  await dialog.getByRole("button", { name: "Bắt đầu soạn" }).click();

  // trang tien do -> tu chuyen sang ban nhap
  await expect(page.getByText("AI đang soạn bài")).toBeVisible();
  await shot(page, "03-tien-do");
  await page.waitForURL(/ban-nhap\/\d+$/, { timeout: 30_000 });
  await expect(page.getByRole("button", { name: "Xuất bản" })).toBeDisabled();
  await expect(page.getByText(/^Đã giữ\s*0\/8\s*khối$/)).toBeVisible();

  // bam nguon cua y -> cot trai to doan trich
  await page
    .getByRole("button", { name: /Nguồn 1 · tr\./ })
    .first()
    .click();
  await expect(page.locator("mark").first()).toBeVisible();
  await shot(page, "04-ban-nhap");

  // khoi co canh bao do can xac nhan
  const knowledge = page
    .locator("section", { has: page.getByRole("heading", { name: "Kiến thức cần nhớ" }) })
    .first();
  await knowledge.getByRole("button", { name: "Giữ" }).click();
  await expect(page.getByRole("dialog").getByText("Khối còn cảnh báo đỏ")).toBeVisible();
  await page.getByRole("button", { name: "Đã xem, vẫn giữ" }).click();
  await expect(knowledge.getByText("Đã giữ")).toBeVisible();

  // tai anh vao o [Can hinh]
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    knowledge.getByRole("button", { name: "Tải ảnh" }).click(),
  ]);
  await chooser.setFiles({
    name: "do-thi.png",
    mimeType: "image/png",
    buffer: Buffer.from([137, 80, 78, 71]),
  });
  await expect(page.getByText("Đã chèn ảnh vào bài")).toBeVisible();

  // soan lai mot khoi
  const tips = page
    .locator("section", { has: page.getByRole("heading", { name: "Mẹo làm bài HSA" }) })
    .first();
  await tips.getByRole("button", { name: "Soạn lại" }).click();
  await page.getByLabel("Yêu cầu thêm (không bắt buộc)").fill("ngắn gọn hơn");
  await page.getByRole("dialog").getByRole("button", { name: "Soạn lại" }).click();
  await expect(tips.getByText("AI đang soạn lại khối này…")).toBeVisible();
  await expect(tips.getByText("AI đang soạn lại khối này…")).toBeHidden({ timeout: 15_000 });

  // giu cac khoi con lai
  for (const name of [
    "Tóm tắt",
    "Mục tiêu bài học",
    "Phương pháp giải từng dạng",
    "Ví dụ có lời giải",
    "Mẹo làm bài HSA",
    "Tự kiểm tra nhanh",
  ]) {
    const sec = page.locator("section", { has: page.getByRole("heading", { name, exact: true }) }).first();
    await sec.getByRole("button", { name: "Giữ" }).click();
    const ack = page.getByRole("button", { name: "Đã xem, vẫn giữ" });
    if (await ack.isVisible().catch(() => false)) await ack.click();
    await expect(sec.getByText(/Đã giữ|Đã sửa/).first()).toBeVisible();
  }
  const mistakes = page
    .locator("section", { has: page.getByRole("heading", { name: "Lỗi sai thường gặp" }) })
    .first();
  await mistakes.getByRole("button", { name: "Giữ" }).click();
  await expect(page.getByRole("button", { name: "Xuất bản" })).toBeEnabled();
  await shot(page, "05-du-dieu-kien");
  await page.getByRole("button", { name: "Xuất bản" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Xuất bản" }).click();
  await page.waitForURL(/bai-hoc\/\d+$/);
  const lessonId = page.url().split("/").pop();
  await expect(page.getByText("Chuẩn khung v1")).toBeVisible();
  await page.goto("/admin/kien-thuc?mon=MATH&cd=34");
  await expect(page.getByText("Chuẩn khung v1").first()).toBeVisible();
  await shot(page, "05b-kien-thuc-sau-xuat-ban");

  // hoc sinh xem bai theo khung + tu kiem tra nhanh
  await page.evaluate(() => {
    const raw = localStorage.getItem("mock:study");
    const study = raw ? JSON.parse(raw) : { fullName: "Nguyễn Văn Minh", scienceSubjects: [] };
    localStorage.setItem("mock:study", JSON.stringify({ ...study, onboardingStatus: "SKIPPED" }));
  });
  await page.reload();
  await login(page, "minh@example.com");
  await page.waitForURL((u) => !u.pathname.startsWith("/dang-nhap"));
  await page.goto(`/kien-thuc/bai-hoc/${lessonId}`);
  await expect(page.getByRole("heading", { name: "Kiến thức cần nhớ" })).toBeVisible();
  await expect(page.getByText("Ghi nhớ").first()).toBeVisible();
  await page.getByRole("button", { name: "Xem lời giải" }).first().click();
  await expect(page.getByText(/Đáp số:/).first()).toBeVisible();
  await shot(page, "06-hoc-sinh");
  await page.getByRole("button", { name: "Làm bài tự kiểm tra" }).click();
  await page.waitForURL(/luyen-tap\/\d+/);
  await expect(page.getByText(/Câu 1/).first()).toBeVisible({ timeout: 30_000 });
  await shot(page, "07-tu-kiem-tra");
  expect(nesting).toEqual([]);
});

test("chuẩn hóa bài cũ → so sánh: hai cột cuộn được tới hết nội dung", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/dang-nhap");
  await page.evaluate(() => {
    ["mock:aigen-db", "mock:admin-db", "mock:lesson-ai-db"].forEach((k) => localStorage.removeItem(k));
  });
  await login(page, "admin@hsa.test");
  await page.waitForURL(/\/admin/);
  await page.goto("/admin/kien-thuc/bai-hoc/2");
  await page.getByRole("button", { name: "Chuẩn hóa theo khung" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Chuẩn hóa", exact: true }).click();
  await page.waitForURL(/ban-nhap\/\d+$/, { timeout: 30_000 });
  await page.getByRole("button", { name: "So sánh với bài cũ" }).click();

  for (const label of ["Bài cũ", "Bản chuẩn hóa"]) {
    const col = page.getByRole("dialog").getByLabel(label, { exact: true });
    const box = await col.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight }));
    expect(box.sh).toBeGreaterThan(box.ch); // noi dung dai hon khung -> phai cuon duoc
    await col.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    const atEnd = await col.evaluate((el) => Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop) < 2);
    expect(atEnd).toBe(true);
    // khoi cuoi cung nam tron trong khung nhin cua cot
    const last = col.locator(":scope > div > div").last();
    await expect(last).toBeInViewport({ ratio: 0.9 });
  }
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/08-so-sanh.png` });
});
