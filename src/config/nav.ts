import {
  BookOpen,
  ClipboardList,
  Gauge,
  LayoutDashboard,
  NotebookPen,
  PencilRuler,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Hien o thanh dieu huong duoi tren mobile (dung 5 muc theo dac ta); con lai nam trong menu avatar. */
  mobile?: boolean;
}

export const STUDENT_NAV: NavItem[] = [
  { href: "/bang-dieu-khien", label: "Tổng quan", icon: LayoutDashboard, mobile: true },
  { href: "/kien-thuc", label: "Kiến thức", icon: BookOpen, mobile: true },
  { href: "/luyen-tap", label: "Luyện tập", icon: PencilRuler, mobile: true },
  { href: "/thi-thu", label: "Thi thử", icon: ClipboardList, mobile: true },
  { href: "/so-tay-cau-sai", label: "Sổ tay câu sai", icon: NotebookPen },
  { href: "/nang-luc", label: "Năng lực", icon: Gauge, mobile: true },
  { href: "/ho-so", label: "Hồ sơ", icon: UserRound },
];

export const ADMIN_NAV = [
  { href: "/admin/cau-hoi", label: "Ngân hàng câu hỏi" },
  { href: "/admin/duyet-cau-hoi", label: "Duyệt câu hỏi" },
  { href: "/admin/ngu-lieu", label: "Ngữ liệu" },
  { href: "/admin/kien-thuc", label: "Kiến thức" },
  { href: "/admin/ma-tran-de", label: "Ma trận đề" },
] as const;
