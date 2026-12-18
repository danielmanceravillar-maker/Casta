// Mapa corporal: cada músculo se colorea según las series de la semana (escala de un solo color).
// 0 series = gris; 15 o más = dorado intenso.
const NIVELES = [0, 4, 8, 12, 15]
const COLORES = ['#26262B', '#4A4232', '#7A6A45', '#AD9158', '#D9B56A']
const color = (v) => COLORES[NIVELES.reduce((acc, n, i) => (v >= n ? i : acc), 0)]

// Formas simplificadas de cada grupo muscular (vista frontal y trasera)
const FRONTAL = {
  hombros: ['M30 52 q-12 2 -14 16 l12 2 q2 -10 8 -12z', 'M70 52 q12 2 14 16 l-12 2 q-2 -10 -8 -12z'],
  pecho: ['M32 56 h17 v16 q-10 3 -18 -2z', 'M51 56 h17 l-1 14 q-8 5 -16 2z'],
  brazos: ['M16 70 l12 2 l-2 22 l-11 -1z', 'M84 70 l-12 2 l2 22 l11 -1z', 'M15 95 l11 1 l-3 20 l-9 -1z', 'M85 95 l-11 1 l3 20 l9 -1z'],
  core: ['M36 75 q14 4 28 0 l-2 30 q-12 4 -24 0z'],
  piernas: ['M36 110 h13 l-2 42 h-10z', 'M51 110 h13 l-1 42 h-10z', 'M38 156 h9 l-1 30 h-6z', 'M53 156 h9 l-1 30 h-6z'],
}
const TRASERA = {
  hombros: ['M30 52 q-12 2 -14 16 l12 2 q2 -10 8 -12z', 'M70 52 q12 2 14 16 l-12 2 q-2 -10 -8 -12z'],
  espalda: ['M32 55 h36 l-4 22 q-14 6 -28 0z', 'M37 79 q13 5 26 0 l-2 20 h-22z'],
  brazos: ['M16 70 l12 2 l-2 22 l-11 -1z', 'M84 70 l-12 2 l2 22 l11 -1z', 'M15 95 l11 1 l-3 20 l-9 -1z', 'M85 95 l-11 1 l3 20 l9 -1z'],
  gluteos: ['M36 101 h28 l1 16 q-15 6 -30 0z'],
  piernas: ['M36 119 h13 l-2 33 h-10z', 'M51 119 h13 l-1 33 h-10z', 'M38 156 h9 l-1 30 h-6z', 'M53 156 h9 l-1 30 h-6z'],
}

function Figura({ formas, valores, titulo }) {
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 100 192" className="h-48 w-auto">
        <circle cx="50" cy="30" r="12" fill="#1C1C20" />
        <path d="M45 42 h10 v8 h-10z" fill="#1C1C20" />
        {Object.entries(formas).map(([grupo, paths]) => paths.map((d, i) => (
          <path key={grupo + i} d={d} fill={color(valores[grupo] ?? 0)} stroke="#0A0A0B" strokeWidth="1.5" strokeLinejoin="round">
            <title>{`${grupo}: ${valores[grupo] ?? 0} series`}</title>
          </path>
        )))}
      </svg>
      <figcaption className="mt-1 text-[11px] text-suave">{titulo}</figcaption>
    </figure>
  )
}

export default function MapaCorporal({ valores }) {
  const orden = Object.entries(valores).sort((a, b) => b[1] - a[1])
  const mas = orden.slice(0, 2).filter(([, v]) => v > 0)
  const menos = orden.slice(-2).reverse()
  const fmt = (v) => String(v).replace('.', ',')
  return (
    <div>
      <div className="flex justify-center gap-6">
        <Figura formas={FRONTAL} valores={valores} titulo="Frente" />
        <Figura formas={TRASERA} valores={valores} titulo="Espalda" />
      </div>
      <div className="mt-3 flex items-center justify-center gap-1 text-[10px] text-suave">
        <span>0</span>{COLORES.map((c) => <span key={c} className="h-2 w-6 rounded-sm" style={{ background: c }} />)}<span>15+ series</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div><p className="text-[11px] uppercase tracking-widest text-suave">Más trabajado</p>
          {mas.length ? mas.map(([g, v]) => <p key={g} className="capitalize">{g} <span className="text-suave">· {fmt(v)}</span></p>) : <p className="text-suave">—</p>}</div>
        <div><p className="text-[11px] uppercase tracking-widest text-suave">Menos trabajado</p>
          {menos.map(([g, v]) => <p key={g} className="capitalize">{g} <span className="text-suave">· {fmt(v)}</span></p>)}</div>
      </div>
      <details className="mt-3 text-xs text-suave">
        <summary className="cursor-pointer">Ver tabla</summary>
        <table className="mt-2 w-full">
          <tbody>{orden.map(([g, v]) => <tr key={g}><td className="capitalize">{g}</td><td className="text-right">{fmt(v)} series</td></tr>)}</tbody>
        </table>
      </details>
    </div>
  )
}
