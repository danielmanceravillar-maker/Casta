import { Flame } from 'lucide-react'
import * as P from '../../lib/calculos/progreso.js'
import Anillo from '../../components/graficas/Anillo.jsx'
import GraficaBarras from '../../components/graficas/GraficaBarras.jsx'
import { fechaCorta } from '../../components/graficas/GraficaLinea.jsx'
import MapaCorporal from './MapaCorporal.jsx'
import Calendario from './Calendario.jsx'
import Seccion, { Variacion } from './Seccion.jsx'
import MisPuntos from '../ligas/MisPuntos.jsx'
import NutricionHoy from '../nutricion/NutricionHoy.jsx'
import { FEATURES } from '../../config/features.js'
import ResumenEntrenos from './ResumenEntrenos.jsx'

export default function PestanaResumen({ datos, irA }) {
  const { perfil, series, actividad, logros } = datos
  const hoy = P.fechaLocal()
  const fechas = [...new Set(series.map((s) => s.fecha))]
  const objetivo = perfil.dias_entreno_semana ?? 3
  const racha = P.rachas(fechas, objetivo, hoy)

  // Nivel y experiencia
  const porSemana = {}
  fechas.forEach((f) => { const l = P.lunesDe(f); porSemana[l] = (porSemana[l] ?? 0) + 1 })
  const xp = P.calcularXp({
    entrenos: fechas.length, records: series.filter((s) => s.es_record).length,
    semanasCumplidas: Object.values(porSemana).filter((n) => n >= objetivo).length,
    logros: logros.filter((l) => l.conseguido).length,
  })
  const nivel = P.nivelDeXp(xp)

  // Esta semana frente a la anterior
  const lunes = P.lunesDe(hoy)
  const semana = P.resumenPeriodo(datos, lunes, P.sumarDias(lunes, 6))
  const anterior = P.resumenPeriodo(datos, P.sumarDias(lunes, -7), P.sumarDias(lunes, -1))
  // Mi yo del mes pasado: últimos 30 días frente a los 30 anteriores
  const mes = P.resumenPeriodo(datos, P.sumarDias(hoy, -29), hoy)
  const mesAnt = P.resumenPeriodo(datos, P.sumarDias(hoy, -59), P.sumarDias(hoy, -30))
  const mejorRM = (desde, hasta) => {
    const m = {}
    series.filter((s) => s.fecha >= desde && s.fecha <= hasta).forEach((s) => { m[s.ejercicio_id] = Math.max(m[s.ejercicio_id] ?? 0, s.rm) })
    return m
  }
  const rmAhora = mejorRM(P.sumarDias(hoy, -29), hoy), rmAntes = mejorRM(P.sumarDias(hoy, -59), P.sumarDias(hoy, -30))
  const comunes = Object.keys(rmAhora).filter((k) => rmAntes[k])
  const fuerzaVar = comunes.length ? Math.round(comunes.reduce((t, k) => t + (rmAhora[k] - rmAntes[k]) / rmAntes[k], 0) / comunes.length * 100) : null

  const volumen = P.volumenSemanal(series, 8, hoy).map((v) => ({ ...v, valor: v.volumen }))
  const musculos = P.seriesPorGrupo(series, lunes, P.sumarDias(lunes, 6))

  return (
    <div className="space-y-4">
      {FEATURES.ligas && <MisPuntos alias={perfil.alias} />}
      {FEATURES.nutricion && <NutricionHoy objetivoKcal={perfil.objetivo_kcal} objetivoProteina={perfil.objetivo_proteina_g} onAbrir={() => irA('nutricion')} />}
      {/* Nivel + racha */}
      <section className="relative overflow-hidden rounded-2xl border border-oro/30 bg-gradient-to-br from-tarjeta to-[#1a1712] p-5">
        <div className="flex items-center gap-4">
          <Anillo progreso={nivel.progreso}>
            <div className="text-center leading-none"><p className="text-[9px] uppercase tracking-widest text-suave">Nivel</p><p className="font-titulo text-2xl font-bold text-oro">{nivel.nivel}</p></div>
          </Anillo>
          <div className="flex-1">
            <p className="font-titulo text-xl font-semibold">{nivel.rango}</p>
            <p className="text-xs text-suave">{nivel.xpEnNivel.toLocaleString('es-ES')} / {nivel.xpNecesaria.toLocaleString('es-ES')} XP para el nivel {nivel.nivel + 1}</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-borde"><div className="h-full rounded-full bg-oro transition-all duration-1000" style={{ width: `${nivel.progreso * 100}%` }} /></div>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 border-t border-borde pt-4 text-center">
          <div>
            <Flame size={22} className={`mx-auto ${racha.actual > 0 ? 'llama text-[#FF8A3D]' : 'text-suave'}`} fill={racha.actual > 0 ? '#FF8A3D' : 'none'} />
            <p className="mt-1 font-titulo text-xl font-bold">{racha.actual}</p><p className="text-[10px] text-suave">semanas de racha</p>
          </div>
          <div><p className="font-titulo text-2xl font-bold">{racha.mejor}</p><p className="text-[10px] text-suave">mejor racha</p></div>
          <div>
            <div className="flex justify-center gap-1 pt-1.5">
              {Array.from({ length: objetivo }, (_, i) => <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < racha.estaSemana ? 'bg-oro' : 'bg-borde'}`} />)}
            </div>
            <p className="mt-2 font-titulo text-xl font-bold">{racha.estaSemana}/{objetivo}</p><p className="text-[10px] text-suave">esta semana</p>
          </div>
        </div>
        {racha.estaSemana >= objetivo
          ? <p className="mt-3 text-center text-xs text-progreso">¡Objetivo semanal cumplido! Tu racha sigue viva.</p>
          : <p className="mt-3 text-center text-xs text-suave">Te faltan {objetivo - racha.estaSemana} entrenos para cumplir esta semana.</p>}
      </section>

      <Seccion titulo="Resumen semanal" extra={<span className="text-[11px] text-suave">vs. semana pasada</span>}>
        <div className="grid grid-cols-2 gap-x-4 gap-y-4">
          <Cifra t="Entrenos" v={semana.sesiones} var={P.variacion(semana.sesiones, anterior.sesiones)} />
          <Cifra t="Volumen" v={`${semana.volumen.toLocaleString('es-ES')} kg`} var={P.variacion(semana.volumen, anterior.volumen)} />
          <Cifra t="Récords" v={semana.records} />
          <Cifra t="Series" v={semana.series} var={P.variacion(semana.series, anterior.series)} />
          <Cifra t="Pasos / día" v={semana.pasosMedia?.toLocaleString('es-ES') ?? '—'} var={P.variacion(semana.pasosMedia, anterior.pasosMedia)} />
          <Cifra t="Sueño / noche" v={semana.suenoMedia ? `${String(semana.suenoMedia).replace('.', ',')} h` : '—'} />
        </div>
      </Seccion>

      <Seccion titulo="Músculos esta semana"><MapaCorporal valores={musculos} /></Seccion>

      <Seccion titulo="Volumen semanal" extra={<span className="text-[11px] text-suave">8 semanas</span>}>
        <GraficaBarras datos={volumen} unidad="kg" etiqueta={(d) => `Semana del ${fechaCorta(d.semana)}`} />
      </Seccion>

      <Seccion titulo="Asistencia"><Calendario fechas={fechas} /></Seccion>

      <Seccion titulo="Tú vs. tu yo del mes pasado" extra={<span className="text-[11px] text-suave">30 días</span>}>
        <div className="space-y-3">
          <Comparar t="Entrenos" a={mes.sesiones} b={mesAnt.sesiones} />
          <Comparar t="Volumen" a={mes.volumen} b={mesAnt.volumen} u="kg" />
          <Comparar t="Récords" a={mes.records} b={mesAnt.records} />
          {fuerzaVar !== null && (
            <div className="flex items-center justify-between rounded-xl bg-fondo px-3 py-2.5 text-sm">
              <span>Fuerza estimada</span>
              <span className={`font-titulo font-semibold ${fuerzaVar > 0 ? 'text-progreso' : 'text-suave'}`}>{fuerzaVar > 0 ? '+' : ''}{fuerzaVar} %</span>
            </div>
          )}
        </div>
        <p className="mt-3 text-center text-xs text-suave">
          {mes.sesiones > mesAnt.sesiones ? 'Estás ganando a tu yo del mes pasado. Sigue así.' : mes.sesiones === 0 ? 'Tu yo del mes pasado te está esperando. Empieza hoy.' : 'Cada entreno cuenta: este mes aún puedes superarte.'}
        </p>
      </Seccion>

      <ResumenEntrenos />
    </div>
  )
}

function Cifra({ t, v, var: vr }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-widest text-suave">{t}</p>
      <p className="mt-0.5 flex items-baseline gap-2 font-titulo text-xl font-bold">{v} <Variacion valor={vr} /></p>
    </div>
  )
}

function Comparar({ t, a, b, u = '' }) {
  const max = Math.max(a, b, 1)
  return (
    <div className="text-sm">
      <div className="mb-1 flex justify-between"><span>{t}</span><span className="text-suave">{b.toLocaleString('es-ES')} → <b className="text-texto">{a.toLocaleString('es-ES')}</b> {u}</span></div>
      <div className="space-y-1">
        <div className="h-1.5 rounded-full bg-borde"><div className="h-full rounded-full bg-suave/60" style={{ width: `${(b / max) * 100}%` }} /></div>
        <div className="h-1.5 rounded-full bg-borde"><div className="h-full rounded-full bg-oro transition-all duration-1000" style={{ width: `${(a / max) * 100}%` }} /></div>
      </div>
    </div>
  )
}
