"use client";

import { Hammer } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { useProfile } from "../api";

export function DashboardWelcome() {
  const { data } = useProfile();
  return (
    <>
      <PageHeader title={data ? `Xin chào, ${data.fullName}!` : "Tổng quan"} />
      <EmptyState
        icon={Hammer}
        title="Bảng điều khiển đang được xây dựng"
        description="Phần đăng nhập và hồ sơ đã sẵn sàng. Các màn học tập sẽ được làm ở bước tiếp theo."
      />
    </>
  );
}
