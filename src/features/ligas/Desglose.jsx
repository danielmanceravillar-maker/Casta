import { AlertTriangle, Check } from 'lucide-react'
import Hoja from '../../components/Hoja.jsx'
import { PILARES } from './pilares.js'
import BarraPilares, { Leyenda } from './BarraPilares.jsx'

// Desglose transparente de los puntos de una semana
export default function Desglose({ alias, p, onCerrar }) {
  const d = p?.desglose ?? {}
  return (
    <Hoja titulo={`Puntos de ${alias}`} onCerrar={onCerrar}>
      <div className="space-y-4 pb-2">
        <div className="text-center">
          <p className="font-titulo text-5xl font-bold text-oro">{p?.total ?? 0}</p>
          <p className="text-xs text-suave">de 1000 posibles esta semana</p>
        </div>
        <BarraPilares p={p} alto="h-2.5" />
        <Leyenda />
        {PILARES.map((pil) => (
          <section key={pil.clave} className="rounded-2xl border border-borde bg-fondo p-4">
            <div className="flex items-baseline justify-between">
              <h3 className="flex items-center gap-2 font-semibold"><span className="h-2.5 w-2.5 rounded-full" style={{ background: pil.color }} />{pil.texto}</h3>
              <span className="font-titulo font-bold">{p?.[pil.clave] ?? 0}<span className="text-xs text-suave"> / {pil.max}</span></span>
            </div>
            <div className="mt-2 space-y-1 text-xs text-suave"><Detalle clave={pil.clave} d={d[pil.clave]} /></div>
          </section>
        ))}
        <p className="text-center text-[11px] text-suave">Gana quien más mejora respecto a sí mismo y quien es más constante. Nunca se compara el peso absoluto.</p>
      </div>
    </Hoja>
  )
}

function Linea({ izq, der, ok }) {
  return <p className="flex justify-between gap-2"><span>{izq}</span><span className={ok ? 'text-progreso' : 'text-texto'}>{der}</span></p>
}

function Detalle({ clave, d }) {
  if (!d) return <p>Sin datos todavía.</p>
  if (clave === 'progreso') return (
    <>
      {d.detalle?.length ? d.detalle.map((x) => (
        <p key={x.ejercicio} className="flex justify-between gap-2">
          <span className="truncate">{x.ejercicio}{x.base ? ` · ${String(x.base).replace('.', ',')} → ${String(x.actual).replace('.', ',')} kg` : ''}</span>
          <span className="shrink-0 text-texto">{x.base ? `${x.mejora > 0 ? '+' : ''}${String(x.mejora).replace('.', ',')} % · ${x.puntos} pts` : 'línea base'}
            {x.revision && <AlertTriangle size={11} className="ml-1 inline text-oro" />}</span>
        </p>
      )) : <p>Entrena ejercicios oficiales para sumar progreso.</p>}
      <p className="pt-1">Multiplicador por nivel: ×{String(d.multiplicador).replace('.', ',')}. 1 % de mejora = 10 puntos (máx. 100 por ejercicio).</p>
      {d.enRevision && <p className="text-oro">Alguna mejora supera el +10 % semanal: cuenta como +10 % y queda en revisión.</p>}
    </>
  )
  if (clave === 'consistencia') return (
    <>
      <Linea izq="Entrenos esta semana" der={`${d.sesiones} de ${d.objetivo}`} ok={d.sesiones >= d.objetivo} />
      <Linea izq="Racha de semanas cumplidas" der={`${d.racha} (+${d.bonusRacha} %)`} />
      {d.usoComodin && <Linea izq="Día comodín" der="usado" />}
      <p className="pt-1">Cumple tu objetivo para llevarte la base completa; cada semana de racha suma un +5 % (máx. +30 %).</p>
    </>
  )
  if (clave === 'nutricion') return (
    <>
      <Linea izq="Días con comidas registradas" der={d.diasRegistrados} />
      <Linea izq="Días con calorías en objetivo (±10 %)" der={d.diasKcal} />
      <Linea izq="Días llegando a tu proteína" der={d.diasProteina} />
      {d.diasBajoMinimo > 0 && <p className="pt-1 text-baja">{d.diasBajoMinimo} día(s) por debajo del mínimo seguro: esos días no suman puntos de calorías. Comer muy poco no te hace ganar.</p>}
      <p className="pt-1">Cada día: registrar suma 60/7, estar a ±10 % de tu objetivo 70/7 y llegar a tu proteína 70/7. CASTA no sustituye a un profesional de la nutrición.</p>
    </>
  )
  return (
    <>
      <Linea izq={`Récords personales (${d.records})`} der={`${d.detalle?.records ?? 0} pts`} />
      <Linea izq={<span className="flex items-center gap-1">Reto: {d.reto?.texto} {d.reto?.cumplido && <Check size={12} className="text-progreso" />}</span>} der={`${d.detalle?.reto ?? 0} pts`} ok={d.reto?.cumplido} />
      <Linea izq={`Noches de 7 h o más (${d.noches})`} der={`${d.detalle?.descanso ?? 0} pts`} />
      <Linea izq={`Apoyo a amigos (${d.reaccionesDadas} reacciones)`} der={`${d.detalle?.apoyo ?? 0} pts`} />
    </>
  )
}
