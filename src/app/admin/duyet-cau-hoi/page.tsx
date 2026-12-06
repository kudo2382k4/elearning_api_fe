import { redirect } from "next/navigation";

/** Duyet cau hoi nam trong ngan hang cau hoi (tab "Cho duyet" + drawer duyet lien tuc). */
export const instant = false;

export default function Page() {
  redirect("/admin/cau-hoi?status=IN_REVIEW");
}
