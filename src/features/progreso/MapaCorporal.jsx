import { useId, useState } from 'react'
import { VISTAS } from './anatomia.js'

// Mapa corporal anatómico: cada músculo se ilumina según las series de la semana.
// 0 series = grafito; 15 o más = oro intenso con brillo. Toca un músculo para ver su grupo.
const NIVELES = [0, 4, 8, 12, 15]
const COLORES = ['#1E1E22', 'color-mix(in srgb, var(--color-oro) 28%, #1E1E22)', 'color-mix(in srgb, var(--color-oro) 50%, #1E1E22)', 'color-mix(in srgb, var(--color-oro) 75%, #1E1E22)', 'var(--color-oro)']
const nivel = (v) => NIVELES.reduce((acc, n, i) => (v >= n ? i : acc), 0)
const NOMBRES = { pecho: 'Pecho', espalda: 'Espalda', hombros: 'Hombros', brazos: 'Brazos', core: 'Core', piernas: 'Piernas', gluteos: 'Glúteos' }
const fmt = (v) => String(v).replace('.', ',')

function Figura({ vista, valores, titulo, activo, setActivo }) {
  const id = useId().replace(/:/g, '')
  const { viewBox, partes } = VISTAS[vista]
  return (
    <figure className={`relative flex flex-col items-center ${vista === 'frente' ? 'figura-entra' : 'figura-entra figura-entra-2'}`}>
      <svg viewBox={viewBox} className="h-72 w-auto overflow-visible" role="img" aria-label={`Mapa muscular, ${titulo}`}>
        <defs>
          <linearGradient id={`piel${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#202024" /><stop offset="1" stopColor="#141416" />
          </linearGradient>
          <radialGradient id={`luz${id}`} cx="35%" cy="18%" r="85%">
            <stop offset="0" stopColor="#fff" stopOpacity=".22" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".35" />
          </radialGradient>
          <filter id={`brillo${id}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="0.6" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {/* Silueta: los mismos trazados engordados forman el contorno del cuerpo */}
        <g fill={`url(#piel${id})`} stroke={`url(#piel${id})`} strokeWidth="1.1" strokeLinejoin="round">
          {partes.map(([k, , d]) => <path key={k} d={d} />)}
        </g>
        {partes.map(([k, grupo, d]) => {
          const v = grupo ? valores[grupo] ?? 0 : 0
          const n = nivel(v)
          const foco = activo && grupo === activo
          const apagado = activo && grupo !== activo
          return (
            <path key={k} d={d}
              stroke="#0A0A0B" strokeWidth="0.18" strokeLinejoin="round"
              filter={grupo && (n >= 3 || foco) ? `url(#brillo${id})` : undefined}
              opacity={apagado ? 0.35 : 1}
              className={grupo && n >= 3 && !activo ? 'musculo-vivo' : undefined}
              onClick={grupo ? () => setActivo(foco ? null : grupo) : undefined}
              style={{ fill: grupo ? COLORES[n] : '#17171A', transition: 'fill .6s cubic-bezier(.16,1,.3,1), opacity .35s', cursor: grupo ? 'pointer' : 'default' }}>
              {grupo && <title>{`${NOMBRES[grupo]}: ${fmt(v)} series`}</title>}
            </path>
          )
        })}
        {/* Volumen: luz arriba y sombra abajo sobre los músculos, como un material real */}
        <g fill={`url(#luz${id})`} pointerEvents="none" style={{ mixBlendMode: 'soft-light' }}>
          {partes.filter(([, g]) => g).map(([k, , d]) => <path key={k} d={d} />)}
        </g>
      </svg>
      <figcaption className="mt-2 text-[10px] font-semibold uppercase tracking-[.18em] text-tenue">{titulo}</figcaption>
    </figure>
  )
}

export default function MapaCorporal({ valores }) {
  const [activo, setActivo] = useState(null)
  const orden = Object.entries(valores).sort((a, b) => b[1] - a[1])
  const mas = orden.slice(0, 2).filter(([, v]) => v > 0)
  const menos = orden.slice(-2).reverse()
  return (
    <div>
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-6 bottom-6 top-6 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--color-oro)_9%,transparent),transparent)]" />
        <div className="relative flex justify-center gap-4">
          <Figura vista="frente" valores={valores} titulo="Frente" activo={activo} setActivo={setActivo} />
          <Figura vista="espalda" valores={valores} titulo="Espalda" activo={activo} setActivo={setActivo} />
        </div>
      </div>
      <div className="mt-2 h-6 text-center text-xs" aria-live="polite">
        {activo ? <span><b className="text-texto">{NOMBRES[activo]}</b> <span className="text-suave">· {fmt(valores[activo] ?? 0)} series esta semana</span></span>
          : <span className="text-tenue">Toca un músculo para ver sus series</span>}
      </div>
      <div className="mt-1 flex items-center justify-center gap-1 text-[10px] text-suave">
        <span>0</span>{COLORES.map((c) => <span key={c} className="h-1.5 w-6 rounded-full" style={{ background: c }} />)}<span>15+ series</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div><p className="eyebrow">Más trabajado</p>
          {mas.length ? mas.map(([g, v]) => <p key={g}>{NOMBRES[g] ?? g} <span className="text-suave">· {fmt(v)}</span></p>) : <p className="text-suave">—</p>}</div>
        <div><p className="eyebrow">Menos trabajado</p>
          {menos.map(([g, v]) => <p key={g}>{NOMBRES[g] ?? g} <span className="text-suave">· {fmt(v)}</span></p>)}</div>
      </div>
      <details className="mt-3 text-xs text-suave">
        <summary className="cursor-pointer">Ver tabla</summary>
        <table className="mt-2 w-full">
          <tbody>{orden.map(([g, v]) => <tr key={g}><td>{NOMBRES[g] ?? g}</td><td className="text-right">{fmt(v)} series</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  )
}
