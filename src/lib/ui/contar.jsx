import { useEffect, useRef, useState } from 'react'

// Cuenta desde 0 (o desde el valor anterior) hasta el número final: las cifras "suben" al aparecer.
export function useContar(final, ms = 900) {
  const objetivo = Number(final) || 0
  const [v, setV] = useState(0)
  const desde = useRef(0)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setV(objetivo); return }
    const ini = performance.now(), origen = desde.current
    let raf
    const paso = (t) => {
      const p = Math.min(1, (t - ini) / ms)
      const e = 1 - Math.pow(1 - p, 4)
      setV(origen + (objetivo - origen) * e)
      if (p < 1) raf = requestAnimationFrame(paso)
      else desde.current = objetivo
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [objetivo, ms])
  return v
}

// Número que cuenta hacia arriba. decimales = cifras tras la coma.
export function Contador({ valor, decimales = 0, className = '' }) {
  const v = useContar(valor)
  return <span className={className}>{v.toLocaleString('es-ES', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })}</span>
}

// Vibración corta al confirmar acciones (solo Android; en iPhone no hace nada)
export const vibrar = (patron = 12) => { try { navigator.vibrate?.(patron) } catch { /* sin vibración */ } }
