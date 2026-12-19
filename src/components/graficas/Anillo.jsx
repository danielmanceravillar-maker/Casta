import { useEffect, useId, useState } from 'react'

// Anillo de progreso (0 a 1) con trazo dorado metálico
export default function Anillo({ progreso, tam = 76, grosor = 6, color, children }) {
  const id = useId()
  const r = (tam - grosor) / 2, c = 2 * Math.PI * r
  const objetivo = Math.min(1, Math.max(0, progreso || 0))
  const [p, setP] = useState(0)
  useEffect(() => { const r = requestAnimationFrame(() => setP(objetivo)); return () => cancelAnimationFrame(r) }, [objetivo])
  return (
    <div className="relative shrink-0" style={{ width: tam, height: tam }}>
      <svg width={tam} height={tam} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={color ?? 'var(--color-oro-claro)'} /><stop offset="1" stopColor={color ?? 'var(--color-oro-hondo)'} />
          </linearGradient>
        </defs>
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth={grosor} />
        <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={grosor} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.16,1,.3,1)', filter: p > 0 ? `drop-shadow(0 0 6px ${color ?? 'rgba(var(--oro-rgb),.45)'})` : undefined }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}
