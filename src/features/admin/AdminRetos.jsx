import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ChevronLeft, Plus, Pencil, Trash2, BarChart3, Upload, Trophy, Building2, Printer, Download, Copy, Eye, MousePointerClick, Users, CheckCircle2, Mail, ChevronDown } from 'lucide-react'
import { usePlan } from '../../lib/plan.jsx'
import { estiloMarca } from '../../lib/ui/marca.js'
import { plantillaBases } from '../../config/retos.js'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import Cargando from '../../components/Cargando.jsx'
import Hoja from '../../components/Hoja.jsx'
import Opciones from '../../components/Opciones.jsx'
import GraficaBarras from '../../components/graficas/GraficaBarras.jsx'
import { fechaBonita } from '../ligas/fechas.js'
import { fechaLocal } from '../../lib/calculos/progreso.js'
import { provincias as cargarProvincias, gimnasiosDe } from '../gimnasios/api.js'
import { LogoPatrocinador } from '../retos/Retos.jsx'
import * as api from '../retos/api.js'

const ESTADOS = [
  { valor: 'borrador', texto: 'Borrador', detalle: 'Solo lo ves tú' },
  { valor: 'activo', texto: 'Activo', detalle: 'Visible y abierto' },
  { valor: 'pausado', texto: 'Pausado', detalle: 'Oculto, se conserva' },
  { valor: 'finalizado', texto: 'Finalizado', detalle: 'Visible, cerrado' },
]
const COLOR_ESTADO = { borrador: 'bg-white/5 text-suave', activo: 'bg-progreso/15 text-progreso', pausado: 'bg-oro/15 text-oro', finalizado: 'bg-ligas/15 text-ligas' }

// Administración de patrocinadores y retos patrocinados (solo administrador general)
export default function AdminRetos() {
  const { esAdmin, listo } = usePlan()
  const [pats, setPats] = useState(null)
  const [retos, setRetos] = useState(null)
  const [hoja, setHoja] = useState(null)
  const [error, setError] = useState(null)

  const cargar = () => Promise.all([api.patrocinadores(), api.retos()]).then(([p, r]) => { setPats(p); setRetos(r) }).catch((e) => setError(e.message))
  useEffect(() => { if (esAdmin) cargar() }, [esAdmin])

  if (!listo) return <Cargando />
  if (!esAdmin) return <Navigate to="/ajustes" replace />

  return (
    <div className="space-y-4 pb-6">
      <Link to="/admin" className="inline-flex items-center gap-2 text-sm text-suave"><span className="icono-chip h-9 w-9"><ChevronLeft size={18} /></span> Monetización</Link>
      <div><p className="eyebrow text-oro/80">Solo administrador</p><h1 className="font-titulo text-[30px] font-bold leading-tight">Retos patrocinados</h1>
        <p className="mt-1 text-sm text-suave">Crea la marca, después el reto. Empieza en borrador: nadie lo ve hasta que lo pongas «Activo».</p></div>
      {error && <p className="rounded-xl border border-baja/40 p-3 text-sm text-baja">{error}</p>}
      {!pats ? <Cargando /> : (
        <>
          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="eyebrow flex items-center gap-2"><Building2 size={13} /> Patrocinadores</p>
              <button onClick={() => setHoja({ pat: {} })} className="pildora bg-oro/15 text-oro"><Plus size={12} /> Nuevo</button>
            </div>
            {pats.length === 0 ? <p className="text-sm text-suave">Aún no hay ninguno. Crea la primera marca.</p> : (
              <ul className="divide-y divide-borde">
                {pats.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 py-2.5">
                    <LogoPatrocinador p={p} tam="h-9 w-9" />
                    <span className="min-w-0 flex-1"><b className="block truncate text-sm">{p.nombre}</b><span className="block truncate text-[11px] text-suave">{p.web ?? 'Sin web'}</span></span>
                    {p.color && <span className="h-4 w-4 rounded-full" style={{ background: p.color }} aria-label={`Color ${p.color}`} />}
                    <button aria-label="Editar" onClick={() => setHoja({ pat: p })} className="icono-chip h-8 w-8 text-suave"><Pencil size={14} /></button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="eyebrow flex items-center gap-2"><Trophy size={13} /> Retos</p>
              <button disabled={pats.length === 0} onClick={() => setHoja({ reto: {} })} className="pildora bg-oro/15 text-oro disabled:opacity-40"><Plus size={12} /> Nuevo</button>
            </div>
            {retos.length === 0 ? <p className="text-sm text-suave">Aún no hay retos.</p> : (
              <ul className="space-y-2">
                {retos.map((r) => (
                  <li key={r.id} className="rounded-xl border border-borde bg-capa p-3">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-suave">{r.patrocinadores?.nombre}</p>
                        <p className="truncate text-sm font-semibold">{r.titulo}</p>
                        <p className="text-[11px] text-tenue">{fechaBonita(r.inicio)} – {fechaBonita(r.fin)} · {api.TIPOS[r.tipo]?.frase(Number(r.objetivo))}</p>
                      </div>
                      <span className={`pildora shrink-0 ${COLOR_ESTADO[r.estado]}`}>{ESTADOS.find((e) => e.valor === r.estado)?.texto}</span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                      <button onClick={() => setHoja({ reto: r })} className="flex items-center justify-center gap-1.5 rounded-lg border border-borde py-2"><Pencil size={13} /> Editar</button>
                      <button onClick={() => setHoja({ informe: r })} className="flex items-center justify-center gap-1.5 rounded-lg border border-oro/40 py-2 text-oro"><BarChart3 size={13} /> Informe</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {hoja?.pat && <EditarPatrocinador p={hoja.pat} onCerrar={() => setHoja(null)} onHecho={() => { setHoja(null); cargar() }} />}
      {hoja?.reto && <EditarReto r={hoja.reto} pats={pats} onCerrar={() => setHoja(null)} onHecho={() => { setHoja(null); cargar() }} />}
      {hoja?.informe && <Informe r={hoja.informe} onCerrar={() => setHoja(null)} />}
    </div>
  )
}

// ---------------------------------------------------------------------
function EditarPatrocinador({ p, onCerrar, onHecho }) {
  const [f, setF] = useState({ nombre: p.nombre ?? '', web: p.web ?? '', color: p.color ?? '', logo_url: p.logo_url ?? null })
  const [archivo, setArchivo] = useState(null)
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const input = useRef(null)
  async function guardar() {
    setError(null)
    const web = f.web.trim() ? (f.web.trim().startsWith('http') ? f.web.trim().replace(/^http:/, 'https:') : `https://${f.web.trim()}`) : null
    if (f.color && !/^#[0-9A-Fa-f]{6}$/.test(f.color)) return setError('El color debe ser como #FF6A00.')
    setEnviando(true)
    try {
      let x = await api.guardarPatrocinador({ id: p.id, nombre: f.nombre.trim(), web, color: f.color || null })
      if (archivo) x = await api.guardarPatrocinador({ id: x.id, logo_url: await api.subirLogoPatrocinador(x.id, archivo) })
      onHecho()
    } catch (e) { setError(e.message); setEnviando(false) }
  }
  return (
    <Hoja titulo={p.id ? 'Editar patrocinador' : 'Nuevo patrocinador'} onCerrar={onCerrar}>
      <div className="space-y-3 pb-2">
        <div className="flex items-center gap-3">
          {archivo ? <img src={URL.createObjectURL(archivo)} alt="" className="h-12 w-12 rounded-xl bg-white object-contain p-1" /> : <LogoPatrocinador p={{ ...f, nombre: f.nombre || '?' }} tam="h-12 w-12" />}
          <button onClick={() => input.current?.click()} className="flex items-center gap-1.5 rounded-xl border border-borde px-3 py-2 text-sm"><Upload size={15} /> Logo</button>
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden"
            onChange={(e) => { const a = e.target.files?.[0]; if (a && a.size > 2 * 1024 * 1024) return setError('El logo debe pesar menos de 2 MB.'); setArchivo(a ?? null) }} />
        </div>
        <Campo etiqueta="Nombre de la marca" value={f.nombre} maxLength={60} onChange={(e) => setF({ ...f, nombre: e.target.value })} />
        <Campo etiqueta="Web (opcional)" value={f.web} inputMode="url" placeholder="https://marca.com" onChange={(e) => setF({ ...f, web: e.target.value })} />
        <Campo etiqueta="Color de la marca (opcional)" value={f.color} maxLength={7} placeholder="#FF6A00" onChange={(e) => setF({ ...f, color: e.target.value })} />
        {error && <p className="text-sm text-baja">{error}</p>}
        <Boton disabled={f.nombre.trim().length < 2 || enviando} onClick={guardar}>{enviando ? 'Guardando…' : 'Guardar'}</Boton>
        {p.id && <Boton variante="peligro" onClick={async () => { try { await api.borrarPatrocinador(p.id); onHecho() } catch (e) { setError(e.message) } }}><Trash2 size={15} /> Borrar (y sus retos)</Boton>}
      </div>
    </Hoja>
  )
}

// ---------------------------------------------------------------------
function EditarReto({ r, pats, onCerrar, onHecho }) {
  const hoy = fechaLocal()
  const [f, setF] = useState({
    patrocinador_id: r.patrocinador_id ?? pats[0]?.id, titulo: r.titulo ?? '', descripcion: r.descripcion ?? '', tipo: r.tipo ?? 'dias',
    objetivo: r.objetivo ?? 12, inicio: r.inicio ?? hoy, fin: r.fin ?? fechaLocal(new Date(Date.now() + 29 * 864e5)), premio: r.premio ?? '',
    condiciones: r.condiciones ?? '', provincia_id: r.provincia_id ?? '', gimnasio_id: r.gimnasio_id ?? '', max_participantes: r.max_participantes ?? '', estado: r.estado ?? 'borrador',
  })
  const [provs, setProvs] = useState([])
  const [gyms, setGyms] = useState([])
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const cambia = (k) => (e) => setF({ ...f, [k]: e.target.value })
  useEffect(() => { cargarProvincias().then(setProvs).catch(() => {}) }, [])
  useEffect(() => { if (f.provincia_id) gimnasiosDe(Number(f.provincia_id)).then(setGyms).catch(() => setGyms([])); else setGyms([]) }, [f.provincia_id])

  const pat = pats.find((p) => p.id === f.patrocinador_id)
  function rellenarBases() {
    const prov = provs.find((p) => p.id === Number(f.provincia_id))
    const gym = gyms.find((g) => g.id === f.gimnasio_id)
    setF({ ...f, condiciones: plantillaBases({
      patrocinador: pat?.nombre, titulo: f.titulo || '[Reto]', objetivo: api.TIPOS[f.tipo].frase(Number(f.objetivo)), inicio: f.inicio, fin: f.fin,
      premio: f.premio.trim(), maxParticipantes: f.max_participantes ? Number(f.max_participantes) : null,
      ambito: gym ? `la provincia de ${prov?.nombre} y ser socio de ${gym.nombre}` : prov ? `la provincia de ${prov.nombre}` : 'toda España',
    }) })
  }
  async function guardar() {
    setError(null)
    if (f.titulo.trim().length < 3) return setError('Pon un título (mínimo 3 letras).')
    if (f.condiciones.trim().length < 20) return setError('Faltan las bases del reto. Pulsa «Rellenar con la plantilla».')
    if (f.fin < f.inicio) return setError('La fecha de fin es anterior a la de inicio.')
    setEnviando(true)
    try {
      await api.guardarReto({
        id: r.id, patrocinador_id: f.patrocinador_id, titulo: f.titulo.trim(), descripcion: f.descripcion.trim(), tipo: f.tipo, objetivo: Number(f.objetivo),
        inicio: f.inicio, fin: f.fin, premio: f.premio.trim() || null, condiciones: f.condiciones.trim(),
        provincia_id: f.provincia_id ? Number(f.provincia_id) : null, gimnasio_id: f.gimnasio_id || null,
        max_participantes: f.max_participantes ? Number(f.max_participantes) : null, estado: f.estado,
      })
      onHecho()
    } catch (e) { setError(e.message); setEnviando(false) }
  }
  return (
    <Hoja titulo={r.id ? 'Editar reto' : 'Nuevo reto'} onCerrar={onCerrar}>
      <div className="space-y-3 pb-2">
        <Selector etiqueta="Patrocinador" value={f.patrocinador_id} onChange={cambia('patrocinador_id')} opciones={pats.map((p) => [p.id, p.nombre])} />
        <Campo etiqueta="Título" value={f.titulo} maxLength={70} placeholder="Reto 12 días de enero" onChange={cambia('titulo')} />
        <Area etiqueta="Descripción corta" value={f.descripcion} maxLength={400} filas={3} onChange={cambia('descripcion')} />
        <Opciones etiqueta="Qué cuenta" valor={f.tipo} onCambio={(v) => setF({ ...f, tipo: v })} opciones={Object.entries(api.TIPOS).map(([valor, t]) => ({ valor, texto: t.texto }))} />
        <Campo etiqueta={`Objetivo (${api.TIPOS[f.tipo].unidad})`} type="number" inputMode="numeric" min={1} value={f.objetivo} onChange={cambia('objetivo')} ayuda={api.TIPOS[f.tipo].frase(Number(f.objetivo) || 0)} />
        <div className="grid grid-cols-2 gap-2">
          <Campo etiqueta="Empieza" type="date" value={f.inicio} onChange={cambia('inicio')} />
          <Campo etiqueta="Termina" type="date" value={f.fin} onChange={cambia('fin')} />
        </div>
        <Campo etiqueta="Premio (opcional)" value={f.premio} maxLength={200} placeholder="3 packs de proteína para los 3 primeros" onChange={cambia('premio')} />
        <Selector etiqueta="Provincia" value={f.provincia_id} onChange={(e) => setF({ ...f, provincia_id: e.target.value, gimnasio_id: '' })} opciones={[['', 'Toda España'], ...provs.map((p) => [p.id, p.nombre])]} />
        {f.provincia_id && <Selector etiqueta="Gimnasio" value={f.gimnasio_id} onChange={cambia('gimnasio_id')} opciones={[['', 'Cualquiera de la provincia'], ...gyms.map((g) => [g.id, g.nombre])]} />}
        <Campo etiqueta="Plazas máximas (vacío = sin límite)" type="number" inputMode="numeric" min={1} value={f.max_participantes} onChange={cambia('max_participantes')} />
        <div>
          <div className="mb-1.5 flex items-center justify-between"><span className="text-[12px] font-medium text-suave">Bases y condiciones</span>
            <button type="button" onClick={rellenarBases} className="text-[12px] font-semibold text-oro">Rellenar con la plantilla</button></div>
          <Area value={f.condiciones} maxLength={6000} filas={8} onChange={cambia('condiciones')} />
          <p className="mt-1 text-[11px] text-tenue">Revisa los datos entre [corchetes]. Para premios de valor, que lo revise un asesor.</p>
        </div>
        <Opciones etiqueta="Estado" valor={f.estado} onCambio={(v) => setF({ ...f, estado: v })} opciones={ESTADOS} />
        {error && <p className="text-sm text-baja">{error}</p>}
        <Boton disabled={enviando} onClick={guardar}>{enviando ? 'Guardando…' : 'Guardar reto'}</Boton>
        {r.id && <Boton variante="peligro" onClick={async () => { try { await api.borrarReto(r.id); onHecho() } catch (e) { setError(e.message) } }}><Trash2 size={15} /> Borrar reto</Boton>}
      </div>
    </Hoja>
  )
}

function Selector({ etiqueta, opciones, ...props }) {
  return (
    <label className="relative block">
      <span className="mb-1.5 block text-[12px] font-medium text-suave">{etiqueta}</span>
      <select {...props} className="h-12 w-full appearance-none rounded-xl border border-borde bg-capa px-4 pr-10 text-base text-texto outline-none focus:border-oro/70">
        {opciones.map(([v, t]) => <option key={String(v)} value={v}>{t}</option>)}
      </select>
      <ChevronDown size={18} className="pointer-events-none absolute bottom-3.5 right-3 text-suave" />
    </label>
  )
}

function Area({ etiqueta, filas = 4, ...props }) {
  return (
    <label className="block">
      {etiqueta && <span className="mb-1.5 block text-[12px] font-medium text-suave">{etiqueta}</span>}
      <textarea rows={filas} {...props} className="w-full rounded-xl border border-borde bg-capa px-4 py-3 text-base text-texto outline-none focus:border-oro/70" />
    </label>
  )
}

// ---------------------------------------------------------------------
// Informe para el patrocinador: todo agregado, imprimible y exportable
// ---------------------------------------------------------------------
function Informe({ r, onCerrar }) {
  const [m, setM] = useState(null)
  const [gan, setGan] = useState(null)
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState(null)
  useEffect(() => {
    Promise.all([api.metricas(r.id), api.ganadores(r.id)]).then(([a, b]) => { setM(a); setGan(b) }).catch((e) => setError(e.message))
  }, [r.id])

  const porDia = (m?.por_dia ?? []).map((d) => ({ etiqueta: fechaBonita(d.dia), valor: d.vistas, uniones: d.uniones }))
  const tasa = (a, b) => (b ? `${Math.round((a / b) * 100)} %` : '—')
  return (
    <Hoja titulo="Informe del reto" onCerrar={onCerrar}>
      {error ? <p className="text-sm text-baja">{error}</p> : !m ? <Cargando /> : (
        <div className="space-y-4 pb-2" style={estiloMarca(r.patrocinadores?.color)}>
          <div><p className="text-[11px] font-semibold uppercase tracking-wider text-oro">{m.patrocinador}</p><p className="font-titulo text-lg font-bold">{r.titulo}</p>
            <p className="text-xs text-suave">{fechaBonita(r.inicio)} – {fechaBonita(r.fin)}</p></div>
          <div className="grid grid-cols-2 gap-2">
            <Kpi Icono={Eye} t="Personas alcanzadas" v={m.personas_alcanzadas} d={`${m.vistas} vistas en total`} />
            <Kpi Icono={Users} t="Participantes" v={m.participantes} d={`${tasa(m.participantes, m.personas_alcanzadas)} de quienes lo vieron`} />
            <Kpi Icono={CheckCircle2} t="Completaron" v={m.completados} d={`${tasa(m.completados, m.participantes)} de participantes`} />
            <Kpi Icono={MousePointerClick} t="Clics a la web" v={m.clics_web} d={`${m.personas_clic} personas distintas`} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Kpi t="Progreso medio" v={m.progreso_medio != null ? `${m.progreso_medio} %` : '—'} d="del objetivo" />
            <Kpi t="Entrenos registrados" v={m.entrenos_registrados} d="por participantes, en fechas" />
          </div>
          {porDia.length > 0 && (
            <div><p className="mb-2 text-sm font-semibold">Vistas por día</p><GraficaBarras datos={porDia} unidad="vistas" alto={100} /></div>
          )}
          <Reparto titulo="Participantes por provincia" filas={(m.por_provincia ?? []).map((x) => [x.provincia, x.participantes])} />
          <Reparto titulo="Participantes por nivel" filas={(m.por_nivel ?? []).map((x) => [x.nivel === 'otros' ? 'Otros (grupos de menos de 5)' : x.nivel, x.participantes])} />
          <p className="text-[10px] leading-relaxed text-tenue">Datos agregados y anónimos. Los grupos de menos de 5 personas se juntan en «Otras» para que nadie sea identificable. Puedes enviar este informe a la marca.</p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <button onClick={() => imprimirInforme(r, m)} className="flex items-center justify-center gap-1.5 rounded-xl border border-borde py-2.5"><Printer size={15} /> Imprimir / PDF</button>
            <button onClick={() => csvInforme(r, m)} className="flex items-center justify-center gap-1.5 rounded-xl border border-borde py-2.5"><Download size={15} /> CSV</button>
          </div>

          <div className="rounded-xl border border-oro/30 bg-oro/5 p-3">
            <p className="flex items-center gap-2 text-sm font-semibold"><Mail size={14} className="text-oro" /> Ganadores para entregar premio</p>
            <p className="mt-1 text-[11px] text-suave">Solo quienes completaron el reto y aceptaron que les contactes. Esto es solo para ti: no se lo pases a la marca sin su permiso.</p>
            {gan?.length ? (
              <>
                <ol className="mt-2 space-y-1 text-xs">{gan.map((g, i) => <li key={g.email} className="flex justify-between gap-2"><span>{i + 1}. <b>{g.alias ?? 'Sin alias'}</b> · {g.email}</span><span className="shrink-0 text-tenue">{fechaBonita(g.completado_en.slice(0, 10))}</span></li>)}</ol>
                <button onClick={async () => { await navigator.clipboard?.writeText(gan.map((g) => g.email).join(', ')); setAviso('Emails copiados'); setTimeout(() => setAviso(null), 2000) }}
                  className="mt-2 flex items-center gap-1.5 text-xs text-oro"><Copy size={13} /> {aviso ?? 'Copiar emails'}</button>
              </>
            ) : <p className="mt-2 text-xs text-tenue">Aún nadie.</p>}
          </div>
        </div>
      )}
    </Hoja>
  )
}

function Kpi({ Icono, t, v, d }) {
  return (
    <div className="rounded-xl border border-white/5 bg-capa p-3">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-suave">{Icono && <Icono size={12} className="shrink-0 text-oro" />} <span className="leading-tight">{t}</span></p>
      <p className="cifra mt-1.5 text-2xl">{v}</p>
      <p className="mt-0.5 text-[10px] leading-tight text-tenue">{d}</p>
    </div>
  )
}

function Reparto({ titulo, filas }) {
  if (!filas.length) return null
  const total = filas.reduce((s, [, c]) => s + c, 0) || 1
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">{titulo}</p>
      <ul className="space-y-1.5">{filas.map(([n, c]) => (
        <li key={n}><div className="flex justify-between text-xs"><span className="capitalize">{n}</span><span className="tabular-nums text-suave">{c} · {Math.round((c / total) * 100)} %</span></div>
          <div className="barra mt-1"><span className="bg-oro" style={{ width: `${(c / total) * 100}%` }} /></div></li>
      ))}</ul>
    </div>
  )
}

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
function imprimirInforme(r, m) {
  const w = window.open('', '_blank'); if (!w) return
  const fila = (t, v) => `<tr><td>${esc(t)}</td><td style="text-align:right"><b>${esc(v)}</b></td></tr>`
  const lista = (arr, k) => (arr ?? []).map((x) => fila(x[k], x.participantes)).join('')
  w.document.write(`<html><head><meta charset="utf-8"><title>Informe ${esc(r.titulo)}</title><style>
    body{font-family:system-ui,sans-serif;max-width:720px;margin:32px auto;color:#111;padding:0 16px}h1{margin:0 0 4px}h2{font-size:15px;margin:24px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px}
    table{width:100%;border-collapse:collapse}td{padding:6px 0;border-bottom:1px solid #eee;font-size:14px}.pie{margin-top:28px;font-size:11px;color:#666}</style></head><body>
    <p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#888">Informe para ${esc(m.patrocinador)} · CASTA</p>
    <h1>${esc(r.titulo)}</h1><p>${esc(fechaBonita(r.inicio))} – ${esc(fechaBonita(r.fin))} · ${esc(api.TIPOS[r.tipo]?.frase(Number(r.objetivo)))}${r.premio ? ` · Premio: ${esc(r.premio)}` : ''}</p>
    <h2>Resultados</h2><table>${fila('Personas alcanzadas (vieron el reto)', m.personas_alcanzadas)}${fila('Vistas totales', m.vistas)}${fila('Participantes', m.participantes)}
    ${fila('Completaron el reto', m.completados)}${fila('Progreso medio', m.progreso_medio != null ? `${m.progreso_medio} %` : '—')}${fila('Entrenos registrados por participantes', m.entrenos_registrados)}
    ${fila('Clics a la web de la marca', m.clics_web)}${fila('Personas que hicieron clic', m.personas_clic)}${fila('Aceptan contacto para premio', m.aceptan_contacto)}</table>
    <h2>Por provincia</h2><table>${lista(m.por_provincia, 'provincia')}</table><h2>Por nivel</h2><table>${lista(m.por_nivel, 'nivel')}</table>
    <p class="pie">Datos agregados y anónimos. Los grupos de menos de 5 personas se agrupan en «Otras». No incluye datos personales ni de salud. Generado el ${esc(new Date().toLocaleDateString('es-ES'))}.</p>
    <script>setTimeout(()=>print(),300)</script></body></html>`)
  w.document.close()
}

function csvInforme(r, m) {
  const filas = [['metrica', 'valor'], ['patrocinador', m.patrocinador], ['reto', r.titulo], ['inicio', r.inicio], ['fin', r.fin],
    ...['personas_alcanzadas', 'vistas', 'participantes', 'completados', 'progreso_medio', 'entrenos_registrados', 'clics_web', 'personas_clic', 'aceptan_contacto'].map((k) => [k, m[k] ?? '']),
    [], ['dia', 'vistas', 'uniones'], ...(m.por_dia ?? []).map((d) => [d.dia, d.vistas, d.uniones]),
    [], ['provincia', 'participantes'], ...(m.por_provincia ?? []).map((x) => [x.provincia, x.participantes]),
    [], ['nivel', 'participantes'], ...(m.por_nivel ?? []).map((x) => [x.nivel, x.participantes])]
  const txt = filas.map((f) => f.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([`\uFEFF${txt}`], { type: 'text/csv;charset=utf-8' }))
  a.download = `informe-${r.titulo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
