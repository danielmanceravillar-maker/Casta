import { useEffect, useState } from 'react'
import { Search, Star, Zap, Plus, Trash2, ChevronLeft, Camera } from 'lucide-react'
import Hoja from '../../components/Hoja.jsx'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import Stepper from '../../components/Stepper.jsx'
import { MOMENTOS, macrosDe, sumar } from '../../lib/calculos/comida.js'
import * as api from './api.js'
import FotoComida from './FotoComida.jsx'
import { usePlan } from '../../lib/plan.jsx'

const PESTANAS = [['buscar', 'Buscar', Search], ['favoritas', 'Favoritas', Star], ['rapido', 'Rápido', Zap], ['crear', 'Crear', Plus]]
const FOTO = ['foto', 'Foto', Camera]

// Panel para añadir comida: buscar alimento → elegir cantidad → añadir (3 toques)
export default function AnadirAlimento({ momento: momentoInicial, userId, onAnadir, onCerrar, pestanaInicial = 'buscar' }) {
  const { ajustes, esAdmin } = usePlan()
  const conFoto = Boolean(ajustes.foto_ia_activa || esAdmin)
  // La pestaña Foto siempre se ve; si la IA está apagada explica que llega pronto
  const pestanas = [PESTANAS[0], FOTO, ...PESTANAS.slice(1)]
  const [pestana, setPestana] = useState(pestanaInicial)
  const [momento, setMomento] = useState(momentoInicial)
  const [elegido, setElegido] = useState(null) // alimento para elegir cantidad
  const titulo = elegido ? elegido.nombre : `Añadir a ${MOMENTOS.find((m) => m.clave === momento)?.texto.toLowerCase()}`

  return (
    <Hoja titulo={titulo} onCerrar={onCerrar}>
      {elegido ? (
        <Cantidad alimento={elegido} momento={momento} setMomento={setMomento} onVolver={() => setElegido(null)}
          onAnadir={(e) => onAnadir([e])} />
      ) : (
        <div className="pb-2">
          <div className={`mb-3 grid grid-cols-5 gap-1 rounded-xl border border-borde bg-capa p-1 text-xs`}>
            {pestanas.map(([k, t, I]) => (
              <button key={k} onClick={() => setPestana(k)} className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 ${pestana === k ? 'bg-tarjeta text-texto' : 'text-suave'}`}>
                <I size={15} />{t}</button>
            ))}
          </div>
          {pestana === 'buscar' && <Buscar onElegir={setElegido} />}
          {pestana === 'foto' && <FotoComida momento={momento} onAnadir={onAnadir} disponible={conFoto} />}
          {pestana === 'favoritas' && <Favoritas momento={momento} onAnadir={onAnadir} />}
          {pestana === 'rapido' && <Rapido momento={momento} onAnadir={(e) => onAnadir([e])} />}
          {pestana === 'crear' && <Crear userId={userId} onCreado={setElegido} />}
        </div>
      )}
    </Hoja>
  )
}

function FilaAlimento({ a, onClick, detalle }) {
  return (
    <li>
      <button onClick={onClick} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left active:bg-fondo">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{a.nombre}{a.creado_por && <span className="ml-1 text-[10px] text-oro">propio</span>}</span>
          <span className="block text-[11px] text-suave">{detalle ?? `${Math.round(a.kcal)} kcal · P ${a.proteinas} g · por 100 g`}</span>
        </span>
        <Plus size={18} className="shrink-0 text-oro" />
      </button>
    </li>
  )
}

function Buscar({ onElegir }) {
  const [texto, setTexto] = useState('')
  const [lista, setLista] = useState(null)
  const [recientes, setRecientes] = useState([])
  useEffect(() => { api.recientes().then(setRecientes).catch(() => {}) }, [])
  useEffect(() => {
    if (texto.trim().length < 2) { setLista(null); return }
    const t = setTimeout(() => api.buscar(texto).then(setLista).catch(() => setLista([])), 250)
    return () => clearTimeout(t)
  }, [texto])

  return (
    <div>
      {/* Lo que más repites, arriba y a un toque */}
      {!lista && recientes.length > 0 && (
        <div className="mb-3">
          <p className="eyebrow">Recientes</p>
          <ul className="mt-1 divide-y divide-borde">
            {recientes.map((a) => <FilaAlimento key={a.id} a={a} onClick={() => onElegir(a)}
              detalle={`${a.ultimaCantidad} g la última vez · ${macrosDe(a, a.ultimaCantidad).kcal} kcal`} />)}
          </ul>
        </div>
      )}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-suave" />
        <input autoFocus={!recientes.length} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar: pollo, arroz, plátano…"
          className="h-12 w-full rounded-xl border border-borde bg-capa pl-9 pr-3 text-base outline-none focus:border-oro focus:ring-4 focus:ring-oro/10" />
      </div>
      {lista && (
        lista.length ? <ul className="mt-2 divide-y divide-borde">{lista.map((a) => <FilaAlimento key={a.id} a={a} onClick={() => onElegir(a)} />)}</ul>
          : <p className="p-4 text-center text-sm text-suave">No lo encuentro. Créalo en la pestaña <b className="text-texto">Crear</b> o usa <b className="text-texto">Rápido</b>.</p>
      )}
    </div>
  )
}

function Cantidad({ alimento, momento, setMomento, onVolver, onAnadir }) {
  const [gramos, setGramos] = useState(alimento.ultimaCantidad || Number(alimento.porcion_g) || 100)
  const [enviando, setEnviando] = useState(false)
  const m = macrosDe(alimento, gramos)
  const chips = [...new Map([
    alimento.porcion_nombre && [Number(alimento.porcion_g), alimento.porcion_nombre],
    [50, '50 g'], [100, '100 g'], [150, '150 g'], [200, '200 g'],
  ].filter(Boolean)).entries()].slice(0, 5)

  async function anadir() {
    if (!(gramos > 0)) return
    setEnviando(true)
    await onAnadir({ momento, descripcion: alimento.nombre, alimento_id: alimento.id, cantidad_g: gramos, ...m })
    setEnviando(false)
  }

  return (
    <div className="space-y-4 pb-2">
      <button onClick={onVolver} className="flex items-center gap-1 text-xs text-suave"><ChevronLeft size={14} /> Otro alimento</button>
      <div className="flex flex-wrap gap-2">
        {chips.map(([g, t]) => (
          <button key={g} onClick={() => setGramos(g)} className={`rounded-full border px-3 py-1.5 text-xs ${gramos === g ? 'border-oro bg-oro/10 text-texto' : 'border-borde text-suave'}`}>
            {t}{!t.endsWith(' g') && <span className="text-suave"> · {g} g</span>}</button>
        ))}
      </div>
      <Stepper valor={gramos} onCambio={setGramos} paso={10} min={1} max={3000} unidad="g" />
      <div className="grid grid-cols-4 gap-2 text-center">
        {[['kcal', m.kcal, ''], ['Proteína', m.proteinas_g, 'g'], ['Carbos', m.carbohidratos_g, 'g'], ['Grasas', m.grasas_g, 'g']].map(([t, v, u]) => (
          <div key={t} className="rounded-xl bg-fondo py-2"><p className="font-titulo text-lg font-semibold">{v}<span className="text-xs text-suave">{u}</span></p><p className="text-[10px] text-suave">{t}</p></div>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {MOMENTOS.map((x) => (
          <button key={x.clave} onClick={() => setMomento(x.clave)} className={`rounded-full px-3 py-1 text-xs ${momento === x.clave ? 'bg-oro text-fondo' : 'bg-fondo text-suave'}`}>{x.texto}</button>
        ))}
      </div>
      <Boton onClick={anadir} disabled={enviando || !(gramos > 0)}>{enviando ? 'Añadiendo…' : `Añadir ${m.kcal} kcal`}</Boton>
    </div>
  )
}

function Favoritas({ momento, onAnadir }) {
  const [lista, setLista] = useState(null)
  const cargar = () => api.favoritas().then(setLista).catch(() => setLista([]))
  useEffect(() => { cargar() }, [])
  if (!lista) return <p className="p-4 text-center text-sm text-suave">Cargando…</p>
  if (!lista.length) return <p className="p-4 text-center text-sm text-suave">Aún no tienes favoritas. Cuando apuntes una comida, pulsa <b className="text-texto">☆ Guardar como favorita</b> debajo de ella y aquí la añadirás de un toque.</p>
  return (
    <ul className="divide-y divide-borde">
      {lista.map((f) => {
        const t = sumar(f.items)
        return (
          <li key={f.id} className="flex items-center gap-2 py-2">
            <div className="min-w-0 flex-1 px-2 py-1">
              <span className="block truncate text-sm font-medium"><Star size={13} className="mr-1 inline text-oro" />{f.nombre}</span>
              <span className="block text-[11px] text-suave">{f.items.length} alimentos · {t.kcal} kcal · P {t.proteinas_g} g</span>
            </div>
            <button onClick={() => onAnadir(f.items.map((i) => ({ ...i, momento })))} className="pildora shrink-0 border border-oro/40 px-3 py-1.5 text-xs font-semibold text-oro active:scale-95">Repetir</button>
            <button aria-label="Borrar favorita" onClick={async () => { await api.borrarFavorita(f.id); cargar() }} className="grid h-9 w-9 place-items-center text-suave active:text-baja"><Trash2 size={15} /></button>
          </li>
        )
      })}
    </ul>
  )
}

function Rapido({ momento, onAnadir }) {
  const [f, setF] = useState({ descripcion: '', kcal: '', proteinas_g: '' })
  const [error, setError] = useState(null)
  async function enviar(e) {
    e.preventDefault()
    const kcal = Number(f.kcal), p = Number(f.proteinas_g || 0)
    if (!f.descripcion.trim()) return setError('Ponle un nombre (por ejemplo, "Menú del día").')
    if (!(kcal > 0) || kcal > 4000) return setError('Las calorías deben estar entre 1 y 4000.')
    if (p < 0 || p * 4 > kcal * 1.05) return setError('Esa proteína no cuadra con las calorías.')
    await onAnadir({ momento, descripcion: f.descripcion.trim(), kcal: Math.round(kcal), proteinas_g: p, carbohidratos_g: 0, grasas_g: 0 })
  }
  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-xs text-suave">Para cuando comes fuera y solo sabes las calorías aproximadas.</p>
      <Campo etiqueta="¿Qué has comido?" value={f.descripcion} maxLength={60} onChange={(e) => setF({ ...f, descripcion: e.target.value })} placeholder="Menú del día" />
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Calorías (kcal)" type="number" inputMode="numeric" value={f.kcal} onChange={(e) => setF({ ...f, kcal: e.target.value })} placeholder="800" />
        <Campo etiqueta="Proteína (g, opcional)" type="number" inputMode="decimal" value={f.proteinas_g} onChange={(e) => setF({ ...f, proteinas_g: e.target.value })} placeholder="35" />
      </div>
      {error && <p className="text-sm text-baja">{error}</p>}
      <Boton type="submit">Añadir</Boton>
    </form>
  )
}

function Crear({ userId, onCreado }) {
  const [f, setF] = useState({ nombre: '', kcal: '', proteinas: '', carbohidratos: '', grasas: '', porcion_g: '100', porcion_nombre: '' })
  const [error, setError] = useState(null)
  const campo = (k, etiqueta, extra = {}) => (
    <Campo etiqueta={etiqueta} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...extra} />)
  async function enviar(e) {
    e.preventDefault(); setError(null)
    const n = (k) => Number(f[k] || 0)
    if (f.nombre.trim().length < 2) return setError('Escribe el nombre del alimento.')
    if (!(n('kcal') >= 0 && n('kcal') <= 900)) return setError('Las calorías por 100 g deben estar entre 0 y 900.')
    if (n('proteinas') + n('carbohidratos') + n('grasas') > 100) return setError('Proteínas + carbohidratos + grasas no pueden pasar de 100 g por cada 100 g.')
    try {
      const a = await api.crearAlimento({ nombre: f.nombre.trim(), categoria: 'propios', kcal: n('kcal'), proteinas: n('proteinas'), carbohidratos: n('carbohidratos'),
        grasas: n('grasas'), porcion_g: n('porcion_g') || 100, porcion_nombre: f.porcion_nombre.trim() || null }, userId)
      onCreado(a)
    } catch (err) { setError(err.message) }
  }
  const num = { type: 'number', inputMode: 'decimal', placeholder: '0' }
  return (
    <form onSubmit={enviar} className="space-y-3">
      <p className="text-xs text-suave">Copia los datos de la etiqueta (columna "por 100 g"). Solo lo verás tú.</p>
      {campo('nombre', 'Nombre', { maxLength: 80, placeholder: 'Mi batido de proteínas' })}
      <div className="grid grid-cols-2 gap-3">
        {campo('kcal', 'Calorías / 100 g', num)}{campo('proteinas', 'Proteínas / 100 g', num)}
        {campo('carbohidratos', 'Carbohidratos / 100 g', num)}{campo('grasas', 'Grasas / 100 g', num)}
        {campo('porcion_nombre', 'Porción (opcional)', { placeholder: '1 vaso', maxLength: 30 })}{campo('porcion_g', 'Gramos de la porción', num)}
      </div>
      {error && <p className="text-sm text-baja">{error}</p>}
      <Boton type="submit">Crear y elegir cantidad</Boton>
    </form>
  )
}
