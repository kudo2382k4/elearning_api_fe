import { redirect } from "next/navigation";

/** Chi chuyen huong sang danh sach yeu cau -> khong kiem tra instant navigation (giong cac trang admin khac). */
export const instant = false;

export default function Page() {
  redirect("/admin/ai/yeu-cau");
}
