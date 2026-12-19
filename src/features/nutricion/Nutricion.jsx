import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Copy, Star, Trash2, HeartPulse, Check, Camera } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import Cargando from '../../components/Cargando.jsx'
import Hoja from '../../components/Hoja.jsx'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import Stepper from '../../components/Stepper.jsx'
import Anillo from '../../components/graficas/Anillo.jsx'
import { MOMENTOS, KCAL_MINIMO, sumar, estadoDia, repartoMacros } from '../../lib/calculos/comida.js'
import { lunesDe, sumarDias } from '../../lib/puntuacion/motor.js'
import { hoyMadrid, fechaBonita } from '../ligas/fechas.js'
import { recalcularPuntos } from '../ligas/api.js'
import AnadirAlimento from './AnadirAlimento.jsx'
import AvisoNutricion from './AvisoNutricion.jsx'
import * as api from './api.js'

const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const r0 = (n) => Math.round(n)

// Nutrición: registro manual de comidas y seguimiento frente a TU objetivo
export default function Nutricion() {
  const { usuario } = useAuth()
  const hoy = hoyMadrid()
  const [fecha, setFecha] = useState(hoy)
  const [perfil, setPerfil] = useState(null)
  const [comidas, setComidas] = useState([])
  const [puntos, setPuntos] = useState(null)
  const [hoja, setHoja] = useState(null) // { tipo: 'anadir'|'editar'|'repetir'|'favorita', ... }
  const [error, setError] = useState(null)
  const [favoritas, setFavoritas] = useState([])
  const pendiente = useRef(null)

  const lunes = lunesDe(fecha)
  const cargar = useCallback(async () => {
    try {
      const [c, p] = await Promise.all([api.comidasEntre(sumarDias(lunes, -1), sumarDias(lunes, 6)), api.puntosSemana(usuario.id, lunes)])
      setComidas(c); setPuntos(p)
    } catch (e) { setError(e.message) }
  }, [lunes, usuario.id])

  useEffect(() => { api.perfilNutricion(usuario.id).then(setPerfil).catch((e) => setError(e.message)) }, [usuario.id])
  useEffect(() => { cargar() }, [cargar])
  const cargarFavoritas = useCallback(() => api.favoritas().then(setFavoritas).catch(() => {}), [])
  useEffect(() => { cargarFavoritas() }, [cargarFavoritas])
  // Al cambiar algo, recalcula los puntos (Pilar C) unos segundos después
  const avisarCambio = () => {
    clearTimeout(pendiente.current)
    pendiente.current = setTimeout(() => { pendiente.current = null; recalcularPuntos().then(() => api.puntosSemana(usuario.id, lunes).then(setPuntos)) }, 3000)
  }
  useEffect(() => () => { if (pendiente.current) { clearTimeout(pendiente.current); recalcularPuntos() } }, [])

  const delDia = useMemo(() => comidas.filter((c) => c.fecha === fecha), [comidas, fecha])
  if (error) return <p className="rounded-xl border border-baja/40 p-3 text-sm text-baja">{error}</p>
  if (!perfil) return <Cargando />

  const objetivo = { objetivoKcal: perfil.objetivo_kcal ?? 2000, objetivoProteina: perfil.objetivo_proteina_g ?? 100, sexo: perfil.sexo }
  const total = sumar(delDia)
  const estado = estadoDia(total, objetivo)
  const reparto = repartoMacros(objetivo.objetivoKcal, objetivo.objetivoProteina)
  const ayer = sumarDias(fecha, -1)
  const deAyer = comidas.filter((c) => c.fecha === ayer)
  const esPasado = fecha < hoy
  const horaMadrid = Number(new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: 'numeric', hour12: false }).format(new Date()))
  const momentoAhora = momentoPorHora(fecha === hoy ? horaMadrid : 13)

  async function anadir(entradas) {
    try {
      const nuevas = await api.anadir(entradas.map((e) => ({ ...e, fecha })))
      setComidas((c) => [...c, ...nuevas]); setHoja(null); avisarCambio()
    } catch (e) { setError(e.message) }
  }
  async function guardarEdicion(c, gramos) {
    const f = gramos / Number(c.cantidad_g)
    const cambios = { cantidad_g: gramos, kcal: r0(c.kcal * f), proteinas_g: +(c.proteinas_g * f).toFixed(1), carbohidratos_g: +(c.carbohidratos_g * f).toFixed(1), grasas_g: +(c.grasas_g * f).toFixed(1) }
    const nueva = await api.actualizar(c.id, cambios)
    setComidas((l) => l.map((x) => (x.id === c.id ? nueva : x))); setHoja(null); avisarCambio()
  }
  async function borrar(c) {
    await api.borrar(c.id); setComidas((l) => l.filter((x) => x.id !== c.id)); setHoja(null); avisarCambio()
  }

  const textoFecha = fecha === hoy ? 'Hoy' : fecha === sumarDias(hoy, -1) ? 'Ayer' : new Date(`${fecha}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' })
  const MENSAJE = {
    vacio: ['Aún no has apuntado nada', 'text-suave'],
    en_objetivo: ['¡En tu objetivo!', 'text-progreso'],
    por_debajo: [`Te quedan ${estado.restantes} kcal`, 'text-texto'],
    por_encima: [`${total.kcal - objetivo.objetivoKcal} kcal por encima`, 'text-oro'],
    bajo_minimo: [`Te quedan ${estado.restantes} kcal`, 'text-texto'],
  }
  const [msg, colorMsg] = MENSAJE[estado.kcal]
  const avisoMinimo = estado.kcal === 'bajo_minimo' && (esPasado || horaMadrid >= 21)

  return (
    <div className="space-y-4">
      {!perfil.aviso_nutricion_en && <AvisoNutricion minimo={KCAL_MINIMO[perfil.sexo] ?? 1200}
        onAceptar={() => { api.aceptarAviso(usuario.id); setPerfil({ ...perfil, aviso_nutricion_en: new Date().toISOString() }) }} />}

      {/* Selector de día */}
      <div className="flex items-center justify-between">
        <button aria-label="Día anterior" onClick={() => setFecha(sumarDias(fecha, -1))} className="grid h-9 w-9 place-items-center rounded-full bg-tarjeta text-suave"><ChevronLeft size={18} /></button>
        <p className="font-titulo font-semibold capitalize">{textoFecha}</p>
        <button aria-label="Día siguiente" disabled={fecha >= hoy} onClick={() => setFecha(sumarDias(fecha, 1))} className="grid h-9 w-9 place-items-center rounded-full bg-tarjeta text-suave disabled:opacity-30"><ChevronRight size={18} /></button>
      </div>

      {/* Resumen del día frente al objetivo */}
      <section className="animar-entrada card p-5">
        <div className="flex items-center gap-5">
          <Anillo progreso={total.kcal / objetivo.objetivoKcal} tam={104} grosor={8}>
            <div className="text-center leading-tight"><p className="font-titulo text-2xl font-bold">{total.kcal}</p><p className="text-[10px] text-suave">de {objetivo.objetivoKcal} kcal</p></div>
          </Anillo>
          <div className="min-w-0 flex-1 space-y-2.5">
            <p className={`text-sm font-semibold ${colorMsg}`}>{msg}</p>
            <Barra texto="Proteína" valor={total.proteinas_g} meta={objetivo.objetivoProteina} color="bg-progreso" ok={estado.proteinaOk} />
            <Barra texto="Carbohidratos" valor={total.carbohidratos_g} meta={reparto.carbohidratos_g} color="bg-ligas" orientativo />
            <Barra texto="Grasas" valor={total.grasas_g} meta={reparto.grasas_g} color="bg-oro" orientativo />
          </div>
        </div>
        {avisoMinimo && (
          <p className="mt-4 flex gap-2 rounded-xl border border-baja/40 bg-baja/5 p-3 text-xs leading-relaxed text-texto">
            <HeartPulse size={16} className="mt-0.5 shrink-0 text-baja" />
            <span>Este día has comido menos de {estado.minimo} kcal, el mínimo seguro. Comer tan poco no te da puntos y puede afectar a tu salud y a tu rendimiento. Si te pasa a menudo, habla con un profesional.</span>
          </p>
        )}
      </section>

      {/* Acciones rápidas: apuntar en 10 segundos */}
      <div className="grid grid-cols-3 gap-2">
        <button disabled={!deAyer.length} onClick={() => setHoja({ tipo: 'repetir' })} className="flex flex-col items-center justify-center gap-1 rounded-xl border border-borde bg-tarjeta py-3 text-xs font-medium leading-tight disabled:opacity-40">
          <Copy size={17} className="text-oro" /> {fecha === hoy ? 'Lo mismo que ayer' : 'Igual que el día anterior'}</button>
        <button onClick={() => setHoja({ tipo: 'anadir', pestana: 'foto', momento: momentoAhora })} className="flex flex-col items-center justify-center gap-1 rounded-xl border border-oro/40 bg-oro/10 py-3 text-xs font-semibold leading-tight">
          <Camera size={17} className="text-oro" /> Foto del plato</button>
        <button onClick={() => setHoja({ tipo: 'anadir', momento: momentoAhora })} className="flex flex-col items-center justify-center gap-1 rounded-xl bg-oro py-3 text-xs font-semibold leading-tight text-fondo">
          <Plus size={18} /> Añadir comida</button>
      </div>

      {/* Favoritas: repetir de un toque */}
      {favoritas.length > 0 && (
        <section>
          <p className="eyebrow mb-2 px-1">Tus favoritas</p>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {favoritas.map((f) => {
              const t = sumar(f.items)
              return (
                <div key={f.id} className="card flex w-40 shrink-0 flex-col gap-2 p-3">
                  <p className="truncate text-sm font-medium"><Star size={12} className="mr-1 inline text-oro" />{f.nombre}</p>
                  <p className="text-[11px] text-suave">{t.kcal} kcal · P {r0(t.proteinas_g)} g</p>
                  <button onClick={() => anadir(f.items.map((i) => ({ ...i, momento: f.momento ?? momentoAhora })))}
                    className="mt-auto rounded-lg border border-oro/40 py-1.5 text-xs font-semibold text-oro active:scale-95">Repetir</button>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Comidas del día */}
      {MOMENTOS.map((m) => {
        const items = delDia.filter((c) => (c.momento ?? 'otro') === m.clave)
        if (!items.length && m.clave === 'otro') return null
        const t = sumar(items)
        return (
          <section key={m.clave} className="animar-entrada card">
            <div className="flex items-center justify-between px-4 pt-3">
              <p className="font-semibold">{m.texto}{items.length > 0 && <span className="ml-2 text-xs font-normal text-suave">{t.kcal} kcal · P {r0(t.proteinas_g)} g</span>}</p>
              <button aria-label={`Añadir a ${m.texto}`} onClick={() => setHoja({ tipo: 'anadir', momento: m.clave })} className="grid h-9 w-9 place-items-center rounded-full bg-oro/15 text-oro"><Plus size={17} /></button>
            </div>
            {items.length > 0 ? (
              <>
                <ul className="mt-1 divide-y divide-borde px-4">
                  {items.map((c) => (
                    <li key={c.id}>
                      <button onClick={() => setHoja({ tipo: 'editar', comida: c })} className="flex w-full items-center gap-3 py-2.5 text-left">
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm">{c.descripcion}</span>
                          <span className="text-[11px] text-suave">{c.cantidad_g ? `${Number(c.cantidad_g)} g · ` : ''}P {Number(c.proteinas_g)} · C {Number(c.carbohidratos_g)} · G {Number(c.grasas_g)}</span></span>
                        <span className="text-sm font-semibold">{c.kcal}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <button onClick={() => setHoja({ tipo: 'favorita', momento: m, items })} className="flex w-full items-center gap-1.5 border-t border-borde px-4 py-2.5 text-xs text-suave active:text-oro">
                  <Star size={13} /> Guardar como favorita</button>
              </>
            ) : <p className="px-4 pb-3 pt-1 text-xs text-suave">Sin registrar</p>}
          </section>
        )
      })}

      {/* Semana frente al objetivo */}
      <section className="animar-entrada card p-4">
        <div className="flex items-baseline justify-between">
          <p className="eyebrow">Tu semana</p>
          <p className="text-sm"><span className="font-titulo text-lg font-bold text-[#e76624]">{puntos?.nutricion ?? 0}</span><span className="text-xs text-suave"> / 200 pts de nutrición</span></p>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center">
          {DIAS.map((d, i) => {
            const f = sumarDias(lunes, i)
            const e = estadoDia(sumar(comidas.filter((c) => c.fecha === f)), objetivo)
            const futuro = f > hoy
            const estilo = futuro ? 'border-borde opacity-30' : e.kcal === 'en_objetivo' ? 'border-progreso bg-progreso/15 text-progreso'
              : e.kcal === 'bajo_minimo' ? 'border-baja/60 text-baja' : e.kcal === 'vacio' ? 'border-borde text-suave' : 'border-oro/60 text-oro'
            return (
              <button key={f} disabled={futuro} onClick={() => setFecha(f)} className="flex flex-col items-center gap-1">
                <span className={`text-[10px] ${f === fecha ? 'font-bold text-texto' : 'text-suave'}`}>{d}</span>
                <span className={`grid h-9 w-9 place-items-center rounded-full border text-xs ${estilo} ${f === fecha ? 'ring-2 ring-texto/40' : ''}`}>
                  {e.kcal === 'en_objetivo' ? <Check size={15} /> : e.kcal === 'vacio' ? '' : `${Math.round(sumar(comidas.filter((c) => c.fecha === f)).kcal / 100) / 10}k`}
                </span>
                <span className={`h-1.5 w-1.5 rounded-full ${e.proteinaOk ? 'bg-progreso' : 'bg-borde'}`} title="Proteína" />
              </button>
            )
          })}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-suave">✓ = dentro de ±10 % de tu objetivo · punto verde = proteína conseguida. Cada día suma: registrar, calorías en objetivo y proteína (máx. 200 pts/semana).</p>
      </section>

      <p className="px-2 pb-4 text-center text-[11px] leading-relaxed text-suave">
        Valores orientativos. CASTA no sustituye a un profesional de la nutrición. Tus comidas son privadas: nadie de tus ligas las ve.
      </p>

      {hoja?.tipo === 'anadir' && <AnadirAlimento momento={hoja.momento} pestanaInicial={hoja.pestana} userId={usuario.id} onAnadir={anadir} onCerrar={() => { setHoja(null); cargarFavoritas() }} />}
      {hoja?.tipo === 'editar' && <Editar comida={hoja.comida} onGuardar={guardarEdicion} onBorrar={borrar} onCerrar={() => setHoja(null)} />}
      {hoja?.tipo === 'repetir' && (
        <Hoja titulo={`Repetir ${fecha === hoy ? 'lo de ayer' : `el ${fechaBonita(ayer)}`}`} onCerrar={() => setHoja(null)}>
          <div className="space-y-3 pb-2">
            <p className="text-sm text-suave">Se copiarán {deAyer.length} alimentos ({sumar(deAyer).kcal} kcal) a {textoFecha.toLowerCase()}. Luego puedes cambiar o borrar lo que quieras.</p>
            <ul className="max-h-48 space-y-1 overflow-y-auto text-sm">{deAyer.map((c) => <li key={c.id} className="flex justify-between"><span className="truncate">{c.descripcion}</span><span className="text-suave">{c.kcal}</span></li>)}</ul>
            <Boton onClick={() => anadir(deAyer.map(({ momento, descripcion, alimento_id, cantidad_g, kcal, proteinas_g, carbohidratos_g, grasas_g }) =>
              ({ momento, descripcion, alimento_id, cantidad_g, kcal, proteinas_g, carbohidratos_g, grasas_g })))}><Copy size={16} /> Copiar todo</Boton>
          </div>
        </Hoja>
      )}
      {hoja?.tipo === 'favorita' && <GuardarFavorita momento={hoja.momento} items={hoja.items} onCerrar={() => { setHoja(null); cargarFavoritas() }} />}
    </div>
  )
}

function momentoPorHora(h) {
  if (h < 11) return 'desayuno'
  if (h < 13) return 'almuerzo'
  if (h < 17) return 'comida'
  if (h < 20) return 'merienda'
  return 'cena'
}

function Barra({ texto, valor, meta, color, ok, orientativo }) {
  return (
    <div>
      <div className="flex justify-between text-[11px]"><span className="text-suave">{texto}{ok && <Check size={11} className="ml-1 inline text-progreso" />}</span>
        <span>{r0(valor)}<span className="text-suave">/{meta} g{orientativo ? '*' : ''}</span></span></div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-borde"><div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${Math.min(100, (valor / (meta || 1)) * 100)}%` }} /></div>
    </div>
  )
}

function Editar({ comida, onGuardar, onBorrar, onCerrar }) {
  const [gramos, setGramos] = useState(Number(comida.cantidad_g) || 0)
  const [enviando, setEnviando] = useState(false)
  return (
    <Hoja titulo={comida.descripcion} onCerrar={onCerrar}>
      <div className="space-y-4 pb-2">
        {comida.cantidad_g ? <>
          <Stepper valor={gramos} onCambio={setGramos} paso={10} min={1} max={3000} unidad="g" />
          <p className="text-center text-sm text-suave">{r0(comida.kcal * (gramos / Number(comida.cantidad_g)))} kcal</p>
          <Boton disabled={enviando || !(gramos > 0)} onClick={async () => { setEnviando(true); await onGuardar(comida, gramos) }}>Guardar cantidad</Boton>
        </> : <p className="text-sm text-suave">{comida.kcal} kcal · P {Number(comida.proteinas_g)} g (registro rápido)</p>}
        <button onClick={() => onBorrar(comida)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-baja/50 py-3 text-sm font-semibold text-baja"><Trash2 size={16} /> Quitar</button>
      </div>
    </Hoja>
  )
}

function GuardarFavorita({ momento, items, onCerrar }) {
  const [nombre, setNombre] = useState(`Mi ${momento.texto.toLowerCase()}`)
  const [hecho, setHecho] = useState(false)
  return (
    <Hoja titulo="Guardar como favorita" onCerrar={onCerrar}>
      <div className="space-y-3 pb-2">
        {hecho ? <p className="rounded-xl border border-progreso/40 p-3 text-sm text-progreso">¡Guardada! La tienes arriba, en <b>Tus favoritas</b>, para repetirla de un toque.</p> : <>
          <p className="text-sm text-suave">{items.length} alimentos · {sumar(items).kcal} kcal. La próxima vez la añades de un toque.</p>
          <Campo etiqueta="Nombre" value={nombre} maxLength={60} onChange={(e) => setNombre(e.target.value)} />
          <Boton onClick={async () => { await api.guardarFavorita(nombre.trim() || momento.texto, momento.clave, items); setHecho(true) }}><Star size={16} /> Guardar</Boton>
        </>}
      </div>
    </Hoja>
  )
}
