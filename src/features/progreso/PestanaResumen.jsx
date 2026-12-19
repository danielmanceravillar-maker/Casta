import { Flame } from 'lucide-react'
import * as P from '../../lib/calculos/progreso.js'
import Anillo from '../../components/graficas/Anillo.jsx'
import GraficaBarras from '../../components/graficas/GraficaBarras.jsx'
import { fechaCorta } from '../../components/graficas/GraficaLinea.jsx'
import MapaCorporal from './MapaCorporal.jsx'
import Calendario from './Calendario.jsx'
import Seccion, { Variacion } from './Seccion.jsx'
import MisPuntos from '../ligas/MisPuntos.jsx'
import Anuncio from '../anuncios/Anuncio.jsx'
import RetosResumen from '../retos/RetosResumen.jsx'
import NutricionHoy from '../nutricion/NutricionHoy.jsx'
import { FEATURES } from '../../config/features.js'
import ResumenEntrenos from './ResumenEntrenos.jsx'
import AvisoTestPendiente from '../registro/AvisoTestPendiente.jsx'
import AvisoLunes from '../compartir/AvisoLunes.jsx'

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
    <div className="escalonar space-y-4">
      <AvisoTestPendiente />
      {FEATURES.ligas && <AvisoLunes />}
      {FEATURES.ligas && <MisPuntos alias={perfil.alias} />}
      <RetosResumen />
      <Anuncio />
      {FEATURES.nutricion && <NutricionHoy objetivoKcal={perfil.objetivo_kcal} objetivoProteina={perfil.objetivo_proteina_g} onAbrir={() => irA('nutricion')} />}
      {/* Nivel + racha */}
      <section className="card relative overflow-hidden p-5">
        <div className="flex items-center gap-4">
          <Anillo progreso={nivel.progreso} tam={84} grosor={7}>
            <div className="text-center leading-none"><p className="text-[9px] font-semibold uppercase tracking-[.18em] text-suave">Nivel</p><p className="cifra mt-1 text-[28px] texto-oro">{nivel.nivel}</p></div>
          </Anillo>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Rango</p>
            <p className="font-titulo text-[22px] font-bold leading-tight">{nivel.rango}</p>
            <div className="barra mt-2.5"><span className="bg-oro" style={{ width: `${nivel.progreso * 100}%` }} /></div>
            <p className="mt-1.5 text-[11.5px] text-suave">{nivel.xpEnNivel.toLocaleString('es-ES')} / {nivel.xpNecesaria.toLocaleString('es-ES')} XP · nivel {nivel.nivel + 1}</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 divide-x divide-borde rounded-2xl border border-borde bg-capa py-3.5 text-center">
          <div>
            <p className="flex items-center justify-center gap-1">
              <Flame size={20} className={racha.actual > 0 ? 'llama text-racha' : 'text-tenue'} fill={racha.actual > 0 ? '#FF8A3D' : 'none'} />
              <span className="cifra text-[24px]">{racha.actual}</span>
            </p>
            <p className="mt-1.5 text-[10.5px] text-suave">semanas de racha</p>
          </div>
          <div><p className="cifra text-[24px]">{racha.mejor}</p><p className="mt-1.5 text-[10.5px] text-suave">mejor racha</p></div>
          <div>
            <p className="cifra text-[24px]">{racha.estaSemana}<span className="text-sm text-tenue">/{objetivo}</span></p>
            <div className="mt-2 flex justify-center gap-1">
              {Array.from({ length: objetivo }, (_, i) => <span key={i} className={`h-1.5 w-4 rounded-full ${i < racha.estaSemana ? 'bg-oro' : 'bg-white/10'}`} />)}
            </div>
          </div>
        </div>
        {racha.estaSemana >= objetivo
          ? <p className="mt-3.5 text-center text-[12.5px] font-medium text-progreso">Objetivo semanal cumplido. Tu racha sigue viva.</p>
          : <p className="mt-3.5 text-center text-[12.5px] text-suave">Te {objetivo - racha.estaSemana === 1 ? 'falta 1 entreno' : `faltan ${objetivo - racha.estaSemana} entrenos`} para cumplir esta semana.</p>}
      </section>

      <Seccion titulo="Resumen semanal" extra={<span className="text-[11px] text-tenue">vs. semana pasada</span>}>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5">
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
            <div className="flex items-center justify-between rounded-xl border border-borde bg-capa px-3.5 py-3 text-sm">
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
      <p className="text-[11.5px] text-suave">{t}</p>
      <p className="mt-1 flex flex-wrap items-center gap-2"><span className="cifra text-[24px]">{v}</span> <Variacion valor={vr} /></p>
    </div>
  )
}

function Comparar({ t, a, b, u = '' }) {
  const max = Math.max(a, b, 1)
  return (
    <div className="text-sm">
      <div className="mb-1 flex justify-between"><span>{t}</span><span className="text-suave">{b.toLocaleString('es-ES')} → <b className="text-texto">{a.toLocaleString('es-ES')}</b> {u}</span></div>
      <div className="space-y-1">
        <div className="barra !h-1.5"><span className="bg-white/25" style={{ width: `${(b / max) * 100}%` }} /></div>
        <div className="barra !h-1.5"><span className="bg-oro" style={{ width: `${(a / max) * 100}%` }} /></div>
      </div>
    </div>
  )
}
