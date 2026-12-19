// Símbolo de CASTA: la "C" dorada con el punto de foco
export default function Marca({ tam = 28, className = '' }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 512 512" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="marca-oro" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-oro-claro)" /><stop offset=".55" stopColor="var(--color-oro)" /><stop offset="1" stopColor="var(--color-oro-hondo)" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="128" fill="#121214" />
      <rect x="1.5" y="1.5" width="509" height="509" rx="126.5" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="3" />
      <path d="M332 176a112 112 0 1 0 0 160" fill="none" stroke="url(#marca-oro)" strokeWidth="46" strokeLinecap="round" />
      <circle cx="356" cy="256" r="20" fill="url(#marca-oro)" />
    </svg>
  )
}
