import { Crown, TrendingUp, Target, CalendarDays, Star } from 'lucide-react'
import * as A from '../../lib/calculos/avanzadas.js'
import { fechaLocal } from '../../lib/calculos/progreso.js'
import { fechaCorta } from '../../components/graficas/GraficaLinea.jsx'
import Candado from './Candado.jsx'

const coma = (n) => String(n).replace('.', ',')

// Estadísticas avanzadas (Premium). Vista previa borrosa para quien no lo tiene.
export default function EstadisticasAvanzadas({ puntos, nombre, series, tests }) {
  const ritmo = A.ritmoMejora(puntos, fechaLocal())
  const futuro = A.proyeccion(ritmo)
  const semana = A.mejorSemana(series)
  const estrella = A.ejercicioEstrella(series, tests)
  const zonas = A.zonasRepeticiones(series)

  const contenido = (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="eyebrow">Estadísticas avanzadas</p>
        <span className="pildora bg-oro/15 text-oro"><Crown size={11} /> Premium</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Dato Icono={TrendingUp} t="Ritmo de mejora" v={ritmo ? `${ritmo.kgMes > 0 ? '+' : ''}${coma(ritmo.kgMes)} kg/mes` : '—'} d={ritmo ? `${nombre}: ${coma(ritmo.porcentajeMes)} % al mes` : `${nombre ?? 'Elige un ejercicio'}: necesita 3 registros en 2 semanas`} />
        <Dato Icono={Target} t="Proyección a 3 meses" v={futuro ? `${coma(futuro)} kg` : '—'} d="Si mantienes tu ritmo (estimación)" />
        <Dato Icono={CalendarDays} t="Tu mejor semana" v={semana ? `${semana.volumen.toLocaleString('es-ES')} kg` : '—'} d={semana ? `Semana del ${fechaCorta(semana.semana)} · ${semana.series} series` : 'Aún sin datos'} />
        <Dato Icono={Star} t="Ejercicio estrella" v={estrella ? `+${coma(estrella.mejora)} %` : '—'} d={estrella?.nombre ?? 'Aún sin datos'} />
      </div>
      <p className="eyebrow mb-2 mt-4">Tus series por repeticiones</p>
      <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-white/5">
        <span className="bg-oro" style={{ width: `${zonas.fuerza}%` }} /><span className="bg-ligas" style={{ width: `${zonas.hipertrofia}%` }} /><span className="bg-progreso" style={{ width: `${zonas.resistencia}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-suave">
        <span><b className="text-oro">{zonas.fuerza} %</b> fuerza (1-5)</span><span><b className="text-ligas">{zonas.hipertrofia} %</b> músculo (6-12)</span><span><b className="text-progreso">{zonas.resistencia} %</b> resist. (13+)</span>
      </div>
    </div>
  )
  return <Candado funcion="estadisticas" titulo="Estadísticas avanzadas">{<div className="card p-5">{contenido}</div>}</Candado>
}

function Dato({ Icono, t, v, d }) {
  return (
    <div className="rounded-xl border border-white/5 bg-capa p-3">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-suave"><Icono size={12} className="shrink-0 text-oro" /> <span className="leading-tight">{t}</span></p>
      <p className="cifra mt-2 text-lg">{v}</p>
      <p className="mt-1 text-[10px] leading-tight text-tenue">{d}</p>
    </div>
  )
}
