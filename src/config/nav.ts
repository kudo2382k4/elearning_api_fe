import {
  BookOpen,
  ClipboardList,
  FileText,
  Flag,
  Grid3x3,
  Gauge,
  LayoutDashboard,
  Library,
  NotebookPen,
  PencilRuler,
  Sparkles,
  UserRound,
  Users,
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

export interface AdminNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Hien badge so cau cho duyet. */
  pendingBadge?: boolean;
  /** Hien badge tim so yeu cau AI dang cho / dang chay. */
  aiBadge?: boolean;
  /** Menu con (hien khi muc cha dang chon). */
  children?: { href: string; label: string }[];
}

export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin/kien-thuc", label: "Kiến thức", icon: BookOpen },
  { href: "/admin/cau-hoi", label: "Ngân hàng câu hỏi", icon: Library, pendingBadge: true },
  { href: "/admin/ngu-lieu", label: "Ngữ liệu chùm", icon: FileText },
  { href: "/admin/ma-tran-de", label: "Ma trận đề", icon: Grid3x3 },
  {
    href: "/admin/ai",
    label: "AI sinh đề",
    icon: Sparkles,
    aiBadge: true,
    children: [
      { href: "/admin/ai/yeu-cau", label: "Yêu cầu sinh" },
      { href: "/admin/ai/tai-lieu", label: "Tài liệu nguồn" },
      { href: "/admin/ai/chi-phi", label: "Chi phí" },
    ],
  },
];

/** Muc sap co trong sidebar quan tri (chua co API). */
export const ADMIN_NAV_SOON: { label: string; icon: LucideIcon }[] = [
  { label: "Báo lỗi câu hỏi", icon: Flag },
  { label: "Người dùng", icon: Users },
];
