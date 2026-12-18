import { useEffect, useMemo, useState } from 'react'
import { Crown, CreditCard, Gift, Check, Palette, Users, UserMinus, Repeat, Clock, Dumbbell, Table2, Download, Flame, Info } from 'lucide-react'
import { usePlan } from '../../lib/plan.jsx'
import { euros, VENTAJAS_GIMNASIO_PRO } from '../../config/monetizacion.js'
import { colorMarcaLegible, esHexValido, estiloMarca } from '../../lib/ui/marca.js'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import Cargando from '../../components/Cargando.jsx'
import Pestanas from '../../components/Pestanas.jsx'
import GraficaBarras from '../../components/graficas/GraficaBarras.jsx'
import { fechaBonita } from '../ligas/fechas.js'
import { fechaLocal } from '../../lib/calculos/progreso.js'
import { pagarGimnasio, portalGimnasio } from '../premium/api.js'
import { esNativa } from '../../lib/nativo.js'
import * as api from './api.js'

const ESTADOS = { trialing: 'En prueba gratis', active: 'Activo', past_due: 'Pago pendiente', canceled: 'Cancelado', unpaid: 'Impagado', incomplete: 'Pago sin completar', ninguna: 'Sin plan' }
const NIVELES = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado', elite: 'Élite' }

// ---------------------------------------------------------------------
// Plan Gimnasio Pro: estado, pagar, gestionar facturas y (admin general) regalar
// ---------------------------------------------------------------------
export function PlanProGimnasio({ g, pro, sus, general, onCambio }) {
  const { ajustes } = usePlan()
  const [error, setError] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const [dias, setDias] = useState(30)
  const [msg, setMsg] = useState(null)
  if (esNativa() ? !pro : (!ajustes.gimnasios_pro_activo && !general)) return null

  const ir = async (fn) => { setError(null); setOcupado(true); try { await fn() } catch (e) { setError(e.message); setOcupado(false) } }
  const regalo = sus?.origen === 'regalo'
  return (
    <section className={`mt-4 animar-entrada p-5 ${pro ? 'card-oro' : 'card'}`}>
      <div className="flex items-center justify-between">
        <p className="eyebrow flex items-center gap-2 text-oro"><Crown size={13} /> Gimnasio Pro</p>
        {pro && <span className="pildora bg-oro/15 text-oro"><Check size={11} /> {regalo ? 'De regalo' : ESTADOS[sus?.estado] ?? 'Activo'}</span>}
      </div>
      {!ajustes.gimnasios_pro_activo && <p className="mt-2 rounded-xl border border-oro/30 bg-oro/5 p-2.5 text-[11px] text-oro">Solo lo ves tú: el interruptor «Gimnasio Pro» está apagado en Monetización.</p>}

      {pro ? (
        <div className="mt-3 space-y-2 text-sm">
          <p className="text-suave">
            {regalo ? <>Pro de regalo hasta el <b className="text-texto">{fechaBonita(sus.fin_periodo.slice(0, 10))}</b>.</>
              : sus?.estado === 'trialing' ? <>Prueba gratis hasta el <b className="text-texto">{fechaBonita((sus.fin_prueba ?? sus.fin_periodo).slice(0, 10))}</b>. Después, {euros(ajustes.precio_gimnasio_cent)} al mes.</>
              : sus?.cancela_al_final ? <>Cancelado: sigue activo hasta el <b className="text-texto">{fechaBonita(sus.fin_periodo.slice(0, 10))}</b>.</>
              : <>Se renueva el <b className="text-texto">{sus?.fin_periodo ? fechaBonita(sus.fin_periodo.slice(0, 10)) : '—'}</b>.</>}
          </p>
          {sus?.estado === 'past_due' && <p className="rounded-xl border border-baja/40 bg-baja/5 p-2.5 text-xs text-baja">El último cobro falló. Actualiza la tarjeta para no perder Pro.</p>}
          {sus?.stripe_customer_id && !regalo && !esNativa() && (
            <Boton variante="borde" disabled={ocupado} onClick={() => ir(() => portalGimnasio(g.id))}><CreditCard size={16} /> Tarjeta, facturas y cancelar</Boton>
          )}
        </div>
      ) : (
        <div className="mt-3">
          <p className="cifra text-3xl">{euros(ajustes.precio_gimnasio_cent)}<span className="ml-1 text-sm font-normal tracking-normal text-suave">al mes · IVA incl.</span></p>
          {ajustes.dias_prueba_gimnasio > 0 && !sus?.prueba_usada && <p className="mt-1 text-xs text-progreso">Los primeros {ajustes.dias_prueba_gimnasio} días gratis. Cancela cuando quieras.</p>}
          <ul className="mt-4 space-y-3">
            {VENTAJAS_GIMNASIO_PRO.map(([t, d]) => (
              <li key={t} className="flex gap-3"><span className="icono-chip h-8 w-8 shrink-0 text-oro"><Check size={15} /></span>
                <span><b className="block text-sm">{t}</b><span className="text-xs text-suave">{d}</span></span></li>
            ))}
          </ul>
          <p className="mt-3 flex gap-2 text-[11px] text-tenue"><Info size={13} className="shrink-0" /> Pagar no da puntos ni sube al gimnasio en la clasificación de la provincia.</p>
          <Boton className="mt-4" disabled={ocupado || !ajustes.pagos_activos} onClick={() => ir(() => pagarGimnasio(g.id))}>
            <Crown size={16} /> {ajustes.pagos_activos ? (ocupado ? 'Abriendo el pago…' : 'Activar Gimnasio Pro') : 'Pagos aún no abiertos'}
          </Boton>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-baja">{error}</p>}

      {general && !(pro && sus?.origen === 'stripe') ? (
        <div className="mt-4 space-y-2 rounded-xl border border-white/5 bg-capa p-3">
          <p className="flex items-center gap-2 text-xs font-semibold"><Gift size={14} className="text-oro" /> Regalar Pro (solo tú)</p>
          <div className="flex items-end gap-2">
            <Campo className="flex-1" etiqueta="Días (0 = quitar)" type="number" inputMode="numeric" min={0} max={3650} value={dias} onChange={(e) => setDias(e.target.value)} />
            <button className="h-12 rounded-xl border border-borde px-4 text-sm font-semibold" onClick={async () => {
              setMsg(null)
              try { setMsg(await api.regalarPro(g.id, Number(dias))); onCambio() } catch (e) { setMsg(e.message) }
            }}>Aplicar</button>
          </div>
          {msg && <p className="text-xs text-suave">{msg}</p>}
        </div>
      ) : null}
    </section>
  )
}

// ---------------------------------------------------------------------
// Marca del gimnasio: color y lema (el logo ya se cambia en «Datos»)
// ---------------------------------------------------------------------
const MUESTRAS = ['#D9B56A', '#FF6A00', '#E5484D', '#2FD08C', '#5B8CFF', '#B57BFF', '#00C2D1', '#F5F3EE']

export function MarcaGimnasio({ g, pro, onGuardado }) {
  const [color, setColor] = useState(g.color_marca ?? '#D9B56A')
  const [lema, setLema] = useState(g.lema ?? '')
  const [error, setError] = useState(null)
  if (!pro) return null
  const valido = esHexValido(color)
  const ajustado = valido ? colorMarcaLegible(color) : null
  async function guardar() {
    setError(null)
    try { onGuardado(await api.editarMarca(g.id, { color_marca: valido ? color.toUpperCase() : null, lema: lema.trim() || null })) } catch (e) { setError(e.message) }
  }
  return (
    <section className="mt-4 animar-entrada space-y-3 card p-5">
      <p className="eyebrow flex items-center gap-2"><Palette size={13} /> Tu marca en CASTA</p>
      <p className="text-xs text-suave">Tu color tiñe la ficha del gimnasio y la liga interna que ven tus socios.</p>
      <div className="flex flex-wrap gap-2">
        {MUESTRAS.map((c) => (
          <button key={c} aria-label={`Color ${c}`} onClick={() => setColor(c)} style={{ background: c }}
            className={`h-9 w-9 rounded-full border-2 ${color.toUpperCase() === c ? 'border-texto' : 'border-transparent'}`} />
        ))}
        <label className="relative grid h-9 w-9 cursor-pointer place-items-center overflow-hidden rounded-full border border-borde text-[10px] text-suave">
          Otro<input type="color" value={valido ? color : '#D9B56A'} onChange={(e) => setColor(e.target.value)} className="absolute inset-0 opacity-0" />
        </label>
      </div>
      <Campo etiqueta="Color (código)" value={color} maxLength={7} onChange={(e) => setColor(e.target.value)} placeholder="#FF6A00" />
      {valido && ajustado !== color.toUpperCase() && <p className="text-[11px] text-tenue">Es muy oscuro para el fondo de la app: se mostrará un poco más claro ({ajustado}).</p>}
      <Campo etiqueta="Lema (opcional)" value={lema} maxLength={80} onChange={(e) => setLema(e.target.value)} placeholder="Aquí se entrena en serio" />
      {/* Vista previa */}
      <div style={estiloMarca(valido ? color : null)} className="rounded-xl border border-oro/40 bg-oro/10 p-3">
        <p className="eyebrow text-oro">Vista previa</p>
        <p className="mt-1 font-titulo text-lg font-bold">{g.nombre}</p>
        {lema.trim() && <p className="text-xs italic text-suave">«{lema.trim()}»</p>}
        <div className="barra mt-2"><span className="bg-oro" style={{ width: '68%' }} /></div>
      </div>
      {error && <p className="text-sm text-baja">{error}</p>}
      <Boton variante="borde" disabled={color && !valido} onClick={guardar}><Check size={16} /> Guardar marca</Boton>
    </section>
  )
}

// ---------------------------------------------------------------------
// Panel de estadísticas Pro (solo la administración del gimnasio)
// ---------------------------------------------------------------------
const MEDIDAS = [
  { valor: 'activos', texto: 'Activos', titulo: 'Socios que entrenaron cada semana', unidad: 'socios' },
  { valor: 'entrenos', texto: 'Entrenos', titulo: 'Entrenos registrados cada semana', unidad: 'entrenos' },
  { valor: 'nuevos', texto: 'Nuevos', titulo: 'Socios nuevos en CASTA cada semana', unidad: 'nuevos' },
]

export function EstadisticasPro({ g, pro }) {
  const [d, setD] = useState(null)
  const [error, setError] = useState(null)
  const [medida, setMedida] = useState('activos')
  const [tabla, setTabla] = useState(false)
  useEffect(() => {
    if (!pro) return
    api.estadisticasPro(g.id).then(setD).catch((e) => setError(e.message))
  }, [g.id, pro])

  const horas = useMemo(() => {
    if (!d?.horas) return null
    const mapa = Object.fromEntries(d.horas.map((h) => [h.hora, h.entrenos]))
    return Array.from({ length: 18 }, (_, i) => i + 6).map((h) => ({ etiqueta: `${h}:00 a ${h + 1}:00`, corta: h, valor: mapa[h] ?? 0 }))
  }, [d])

  if (!pro) return <VistaPreviaPro />
  if (error) return <p className="mt-4 rounded-xl border border-baja/40 p-3 text-sm text-baja">{error}</p>
  if (!d) return <div className="mt-4"><Cargando /></div>

  const semanas = d.semanas ?? []
  const m = MEDIDAS.find((x) => x.valor === medida)
  const datos = semanas.map((s) => ({ etiqueta: `Semana del ${fechaBonita(s.semana)}`, valor: s[medida] }))
  const actual = semanas.at(-1)?.activos ?? 0
  const participacion = d.miembros ? Math.round((actual / d.miembros) * 100) : 0
  const maxEj = Math.max(1, ...(d.ejercicios ?? []).map((e) => e.series))
  const niveles = d.niveles ? Object.entries(d.niveles).sort((a, b) => b[1] - a[1]) : null
  const totalNiveles = niveles ? niveles.reduce((s, [, c]) => s + c, 0) : 0

  return (
    <section className="mt-4 animar-entrada card p-5">
      <div className="flex items-center justify-between">
        <p className="eyebrow">Estadísticas Pro</p>
        <span className="pildora bg-oro/15 text-oro"><Crown size={11} /> Pro</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Kpi Icono={Users} t="Socios en CASTA" v={d.miembros} d={`${participacion} % entrenó esta semana`} />
        <Kpi Icono={Repeat} t="Retención 4 semanas" v={d.retencion != null ? `${d.retencion} %` : '—'} d={d.retencion != null ? 'de los activos hace un mes siguen viniendo' : 'Hace falta un mínimo de 5 socios activos'} />
        <Kpi Icono={UserMinus} t="En riesgo" v={d.en_riesgo} d="entrenaban y llevan 14 días sin venir" alerta={d.en_riesgo > 0} />
        <Kpi Icono={Flame} t="Entrenos esta semana" v={semanas.at(-1)?.entrenos ?? 0} d={`${semanas.at(-2)?.entrenos ?? 0} la semana pasada`} />
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold">{m.titulo}</p>
          <button onClick={() => setTabla(!tabla)} className="flex items-center gap-1 text-[11px] text-suave" aria-pressed={tabla}><Table2 size={13} /> {tabla ? 'Gráfica' : 'Tabla'}</button>
        </div>
        <Pestanas className="mb-3" valor={medida} onCambio={setMedida} opciones={MEDIDAS} />
        {tabla ? (
          <table className="w-full text-left text-xs">
            <thead className="text-suave"><tr><th className="py-1 font-medium">Semana</th><th className="text-right font-medium">Activos</th><th className="text-right font-medium">Entrenos</th><th className="text-right font-medium">Nuevos</th></tr></thead>
            <tbody className="divide-y divide-borde">
              {[...semanas].reverse().map((s) => <tr key={s.semana}><td className="py-1.5">{fechaBonita(s.semana)}</td><td className="text-right tabular-nums">{s.activos}</td><td className="text-right tabular-nums">{s.entrenos}</td><td className="text-right tabular-nums">{s.nuevos}</td></tr>)}
            </tbody>
          </table>
        ) : (
          <>
            <GraficaBarras datos={datos} unidad={m.unidad} alto={130} />
            <div className="mt-1 flex justify-between text-[10px] text-tenue"><span>{semanas[0] && fechaBonita(semanas[0].semana)}</span><span>Esta semana</span></div>
          </>
        )}
      </div>

      <div className="mt-6">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Clock size={14} className="text-oro" /> Horas punta (últimos 30 días)</p>
        {horas ? (
          <>
            <GraficaBarras datos={horas} unidad="entrenos" alto={90} inicial={horas.reduce((m, h, i) => (h.valor > horas[m].valor ? i : m), 0)} />
            <div className="mt-1 flex justify-between text-[10px] text-tenue"><span>6:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div>
            <p className="mt-1 text-[10px] text-tenue">Hora a la que se guarda el entreno en la app (suele ser al terminar).</p>
          </>
        ) : <p className="text-xs text-suave">Se muestra cuando haya al menos 5 socios, para que nadie sea identificable.</p>}
      </div>

      <div className="mt-6 grid gap-5">
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Dumbbell size={14} className="text-oro" /> Ejercicios más usados (30 días)</p>
          {(d.ejercicios ?? []).length === 0 ? <p className="text-xs text-suave">Aún sin datos.</p> : (
            <ul className="space-y-2">
              {d.ejercicios.map((e) => (
                <li key={e.nombre}>
                  <div className="flex justify-between text-xs"><span className="truncate pr-2">{e.nombre}</span><span className="tabular-nums text-suave">{e.series} series</span></div>
                  <div className="barra mt-1"><span className="bg-oro" style={{ width: `${(e.series / maxEj) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Nivel de tus socios</p>
          {niveles ? (
            <ul className="space-y-2">
              {niveles.map(([n, c]) => (
                <li key={n}>
                  <div className="flex justify-between text-xs"><span>{NIVELES[n] ?? n}</span><span className="tabular-nums text-suave">{c} · {Math.round((c / totalNiveles) * 100)} %</span></div>
                  <div className="barra mt-1"><span className="bg-oro" style={{ width: `${(c / totalNiveles) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="text-xs text-suave">Se muestra cuando haya al menos 5 socios.</p>}
        </div>
      </div>

      <button onClick={() => descargarCsv(g.nombre, semanas)} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-borde py-2.5 text-sm"><Download size={15} /> Descargar datos semanales (CSV)</button>
      <p className="mt-3 text-[10px] leading-relaxed text-tenue">Todo son números agregados: no se muestra quién está en riesgo ni datos de salud (peso, altura). Solo cuentan socios reales, no datos de prueba.</p>
    </section>
  )
}

function Kpi({ Icono, t, v, d, alerta }) {
  return (
    <div className="rounded-xl border border-white/5 bg-capa p-3">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-suave"><Icono size={12} className={`shrink-0 ${alerta ? 'text-baja' : 'text-oro'}`} /> <span className="leading-tight">{t}</span></p>
      <p className="cifra mt-2 text-2xl">{v}</p>
      <p className="mt-1 text-[10px] leading-tight text-tenue">{d}</p>
    </div>
  )
}

function VistaPreviaPro() {
  return (
    <section className="relative mt-4 overflow-hidden rounded-2xl border border-borde">
      <div aria-hidden="true" className="pointer-events-none select-none p-5 blur-[6px]">
        <p className="eyebrow">Estadísticas Pro</p>
        <div className="mt-3 grid grid-cols-2 gap-2">{[48, '72 %', 6, 131].map((v, i) => <div key={i} className="rounded-xl bg-capa p-3"><p className="cifra text-2xl">{v}</p></div>)}</div>
        <div className="mt-4 flex h-24 items-end gap-[2px]">{[30, 42, 38, 55, 50, 61, 58, 70, 66, 74, 80, 77].map((h, i) => <span key={i} className="flex-1 rounded-t-[4px] bg-oro/50" style={{ height: `${h}%` }} />)}</div>
      </div>
      <div className="absolute inset-0 grid place-items-center bg-fondo/40 p-6 text-center">
        <div><span className="icono-chip mx-auto h-11 w-11 text-oro"><Crown size={20} /></span>
          <p className="mt-2 font-titulo font-bold">Estadísticas Pro</p>
          <p className="text-xs text-suave">Retención, socios en riesgo, horas punta y más con Gimnasio Pro.</p></div>
      </div>
    </section>
  )
}

function descargarCsv(nombre, semanas) {
  const filas = [['semana', 'socios_activos', 'entrenos', 'nuevos'], ...semanas.map((s) => [s.semana, s.activos, s.entrenos, s.nuevos])]
  const blob = new Blob([`\uFEFF${filas.map((f) => f.join(';')).join('\n')}`], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `casta-${nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-semanas.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// ---------------------------------------------------------------------
// Liga interna (la ven los socios en la ficha del gimnasio Pro)
// ---------------------------------------------------------------------
const PERIODOS = [{ valor: 'mes', texto: 'Este mes' }, { valor: '4s', texto: 'Últimas 4 semanas' }]

export function LigaInterna({ g }) {
  const [periodo, setPeriodo] = useState('mes')
  const [lista, setLista] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    const hoy = fechaLocal()
    const desde = periodo === 'mes' ? `${hoy.slice(0, 8)}01` : fechaLocal(new Date(Date.now() - 27 * 864e5))
    setLista(null)
    api.ligaInterna(g.id, desde).then(setLista).catch((e) => setError(e.message))
  }, [g.id, periodo])

  return (
    <section className="mt-4 animar-entrada">
      <div className="mb-2.5 flex items-center justify-between">
        <p className="eyebrow text-oro">Liga interna · {g.nombre}</p>
        <span className="pildora bg-oro/15 text-oro"><Crown size={11} /> Oficial</span>
      </div>
      <Pestanas className="mb-3" valor={periodo} onCambio={setPeriodo} opciones={PERIODOS} />
      <p className="mb-2 text-[11px] text-suave">Gana quien más cumple su objetivo de días de entreno. No importa cuánto levantes: importa venir.</p>
      {error ? <p className="text-sm text-baja">{error}</p> : !lista ? <Cargando /> : lista.length === 0 ? (
        <p className="card p-6 text-center text-sm text-suave">Todavía nadie ha entrenado en este periodo. ¡Estrena la liga!</p>
      ) : (
        <ol className="space-y-1.5">
          {lista.map((x, i) => (
            <li key={`${x.alias}-${i}`} style={{ animationDelay: `${i * 35}ms` }}
              className={`animar-entrada rounded-xl border px-3 py-2.5 ${x.soy_yo ? 'border-oro/50 bg-oro/5' : 'border-borde bg-tarjeta'}`}>
              <div className="flex items-center gap-3">
                <span className={`cifra w-6 shrink-0 text-center text-base ${i === 0 ? 'text-oro' : i < 3 ? 'text-texto' : 'text-tenue'}`}>{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{x.alias ?? 'Tú'}{x.soy_yo && <span className="ml-1 text-xs text-oro">(tú)</span>}</span>
                <span className="text-right"><span className="cifra text-base">{x.cumplimiento} %</span><span className="block text-[10px] text-suave">{x.dias} días · {x.series} series</span></span>
              </div>
              <div className="barra mt-2 ml-9"><span className="bg-oro" style={{ width: `${x.cumplimiento}%` }} /></div>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 text-center text-[11px] text-suave">Solo salen quienes eligieron aparecer con su alias. Esta liga no cambia la clasificación de la provincia.</p>
    </section>
  )
}
