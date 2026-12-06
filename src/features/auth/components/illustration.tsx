/**
 * Minh hoa goc (khong dung anh ngoai): bang tien do on thi — vong tien do, cot diem, the sach.
 * Chi trang tri nen aria-hidden.
 */
export function StudyIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 320" className={className} aria-hidden="true" role="presentation">
      <defs>
        <linearGradient id="il-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eef3ff" />
          <stop offset="1" stopColor="#e6fbf3" />
        </linearGradient>
        <linearGradient id="il-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b6fe0" />
          <stop offset="1" stopColor="#0647c4" />
        </linearGradient>
      </defs>
      <rect width="400" height="320" rx="24" fill="url(#il-sky)" />
      {/* the bang diem */}
      <rect x="36" y="52" width="210" height="150" rx="16" fill="#fff" stroke="#dbe3f5" />
      <text x="56" y="84" fontSize="13" fontWeight="700" fill="#0f172a">
        Tiến độ ôn luyện
      </text>
      <g transform="translate(56 100)">
        {[38, 62, 50, 80, 70, 92].map((h, i) => (
          <rect
            key={i}
            x={i * 28}
            y={84 - h * 0.84}
            width="16"
            height={h * 0.84}
            rx="4"
            fill="url(#il-bar)"
            opacity={0.55 + i * 0.08}
          />
        ))}
        <path
          d="M8 60 L36 42 L64 50 L92 26 L120 32 L148 12"
          fill="none"
          stroke="#10b981"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="148" cy="12" r="5" fill="#10b981" />
      </g>
      {/* vong tien do */}
      <g transform="translate(296 118)">
        <circle r="54" fill="#fff" stroke="#dbe3f5" />
        <circle r="40" fill="none" stroke="#e8eeff" strokeWidth="12" />
        <circle
          r="40"
          fill="none"
          stroke="#0647c4"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${2 * Math.PI * 40 * 0.78} ${2 * Math.PI * 40}`}
          transform="rotate(-90)"
        />
        <text y="6" textAnchor="middle" fontSize="18" fontWeight="800" fill="#0f172a">
          78%
        </text>
      </g>
      {/* sach + but */}
      <g transform="translate(70 226)">
        <rect width="120" height="22" rx="4" fill="#0647c4" />
        <rect y="-18" x="10" width="110" height="20" rx="4" fill="#6ee7b7" />
        <rect y="-34" x="4" width="100" height="18" rx="4" fill="#c7d6fb" />
      </g>
      <g transform="translate(232 214)">
        <rect width="128" height="56" rx="12" fill="#fff" stroke="#dbe3f5" />
        <circle cx="26" cy="28" r="12" fill="#e6fbf3" />
        <path
          d="M20 28 l4 4 l8 -9"
          fill="none"
          stroke="#10b981"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="48" y="18" width="62" height="8" rx="4" fill="#cbd5e1" />
        <rect x="48" y="32" width="42" height="8" rx="4" fill="#e2e8f0" />
      </g>
      {/* trang tri */}
      <circle cx="356" cy="40" r="6" fill="#6ee7b7" />
      <circle cx="30" cy="260" r="4" fill="#3b6fe0" opacity=".5" />
      <path d="M352 260 l4 8 l8 4 l-8 4 l-4 8 l-4 -8 l-8 -4 l8 -4z" fill="#f59e0b" opacity=".8" />
    </svg>
  );
}
