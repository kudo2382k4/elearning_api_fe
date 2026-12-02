import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { ProfileOverview } from "@/features/account/components/profile-overview";

export const metadata: Metadata = { title: "Hồ sơ" };

/** Chi render sau khi AuthGate khoi phuc phien tren trinh duyet -> khong kiem tra instant navigation. */
export const instant = false;

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Hồ sơ" />
      <ProfileOverview />
    </>
  );
}
