import { redirect } from "next/navigation";

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function AdminIndex() {
  redirect("/admin/cau-hoi");
}
