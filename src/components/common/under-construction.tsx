import { Hammer } from "lucide-react";
import { EmptyState } from "./empty-state";
import { PageHeader } from "./page-header";

/** Trang dang xay dung: khung route da co, giao dien lam theo file prompt tuong ung. */
export function UnderConstruction({ title, prompt }: { title: string; prompt: string }) {
  return (
    <>
      <PageHeader title={title} />
      <EmptyState
        icon={Hammer}
        title="Màn hình đang được xây dựng"
        description={`Làm theo đặc tả trong file ${prompt}. API backend cho màn này đã sẵn sàng.`}
      />
    </>
  );
}
