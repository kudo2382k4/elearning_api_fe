/**
 * Minh hoa goc cho trang gioi thieu: to phieu thi "HSA" co dau tich, mu tot nghiep, but chi, chong sach.
 * Ve bang SVG (khong dung anh ngoai), chi de trang tri.
 */
export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 440" className={className} aria-hidden="true" role="presentation">
      <defs>
        <radialGradient id="hero-blob" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#dbe7ff" />
          <stop offset="1" stopColor="#c7d9fb" />
        </radialGradient>
        <linearGradient id="hero-paper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#eef3fc" />
        </linearGradient>
        <linearGradient id="hero-pencil" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2b62e3" />
          <stop offset="1" stopColor="#4d84f5" />
        </linearGradient>
        <filter id="hero-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#1e3a8a" floodOpacity="0.16" />
        </filter>
      </defs>

      {/* nen */}
      <ellipse cx="270" cy="230" rx="230" ry="200" fill="url(#hero-blob)" opacity="0.75" />
      <path d="M96 92 l6 16 16 6 -16 6 -6 16 -6 -16 -16 -6 16 -6z" fill="#5b8def" />
      <path d="M470 248 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" fill="#a8c3f7" />

      {/* to phieu thi */}
      <g transform="rotate(4 280 220)" filter="url(#hero-shadow)">
        <rect
          x="170"
          y="54"
          width="230"
          height="300"
          rx="20"
          fill="url(#hero-paper)"
          stroke="#dbe5f7"
          strokeWidth="2"
        />
        <text
          x="200"
          y="118"
          fontSize="38"
          fontWeight="800"
          fill="#0f172a"
          fontFamily="Inter, system-ui, sans-serif"
        >
          HSA
        </text>
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(200 ${160 + i * 46})`}>
            {i < 3 ? (
              <>
                <circle cx="12" cy="0" r="12" fill="none" stroke="#2b62e3" strokeWidth="3" />
                <path
                  d="M6 0 l4 4 8 -8"
                  fill="none"
                  stroke="#2b62e3"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            ) : (
              <circle cx="12" cy="0" r="10" fill="none" stroke="#c4d2ee" strokeWidth="2.5" />
            )}
            <circle cx="42" cy="0" r="9" fill="none" stroke="#c4d2ee" strokeWidth="2.5" />
            <circle cx="66" cy="0" r="9" fill="none" stroke="#c4d2ee" strokeWidth="2.5" />
            <rect x="88" y="-5" width={i % 2 ? 70 : 90} height="10" rx="5" fill="#d3ddef" />
          </g>
        ))}
      </g>

      {/* mu tot nghiep */}
      <g transform="translate(330 40) rotate(8)">
        <path d="M0 26 L72 0 L144 26 L72 52 Z" fill="#273449" />
        <path d="M34 40 v26 c0 10 76 10 76 0 v-26 l-38 14z" fill="#1e293b" />
        <path d="M118 34 v40" stroke="#f59e0b" strokeWidth="3" />
        <circle cx="118" cy="78" r="5" fill="#f59e0b" />
      </g>

      {/* but chi */}
      <g transform="translate(386 132) rotate(26)">
        <rect x="0" y="0" width="26" height="190" rx="5" fill="url(#hero-pencil)" />
        <rect x="0" y="-22" width="26" height="22" rx="6" fill="#f87171" />
        <rect x="0" y="-4" width="26" height="8" fill="#e5e7eb" />
        <path d="M0 190 L13 226 L26 190 Z" fill="#fcd9a8" />
        <path d="M8 210 L13 226 L18 210 Z" fill="#1f2937" />
      </g>

      {/* chong sach */}
      <g filter="url(#hero-shadow)">
        <rect x="112" y="318" width="170" height="40" rx="6" fill="#2357d8" />
        <rect x="120" y="326" width="156" height="24" rx="3" fill="#ffffff" />
        <rect x="128" y="268" width="160" height="38" rx="6" fill="#3b74ea" transform="rotate(-3 208 287)" />
        <rect x="136" y="276" width="146" height="22" rx="3" fill="#ffffff" transform="rotate(-3 208 287)" />
      </g>
    </svg>
  );
}
