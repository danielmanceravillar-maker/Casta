import { useEffect, useState } from 'react'
import { Check, Trophy, X } from 'lucide-react'
import Stepper from '../../components/Stepper.jsx'
import { pasoPeso, valoresIniciales, cargaTotal } from '../../lib/calculos/entreno.js'
import { ultimaSerie } from './api.js'

// Un ejercicio dentro del entreno. Registrar una serie = como mucho 3 toques:
// los valores vienen ya rellenos con la serie anterior, se ajustan con −/+ y se confirma con ✓.
export default function TarjetaEjercicio({ ejercicio, series, pesoCorporal, onAnadir, onBorrar }) {
  const [peso, setPeso] = useState(null)
  const [reps, setReps] = useState(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    const ultimaAqui = series[series.length - 1]
    if (ultimaAqui) { setPeso(Number(ultimaAqui.peso_kg)); setReps(Number(ultimaAqui.repeticiones)); return }
    ultimaSerie(ejercicio.id).then((u) => {
      const v = valoresIniciales(ejercicio, u)
      setPeso(v.peso); setReps(v.reps)
    }).catch(() => { const v = valoresIniciales(ejercicio, null); setPeso(v.peso); setReps(v.reps) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ejercicio.id])

  async function confirmar() {
    if (!(reps >= 1) || peso === '' || peso < 0) return
    setEnviando(true)
    await onAnadir(ejercicio, Number(peso), Number(reps))
    setEnviando(false)
  }

  const corporal = ejercicio.usa_peso_corporal
  return (
    <section className="animar-entrada rounded-2xl border border-borde bg-tarjeta p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="font-titulo text-lg font-semibold">{ejercicio.nombre}</h3>
        <span className="text-xs capitalize text-suave">{ejercicio.grupo_muscular}</span>
      </div>

      {series.length > 0 && (
        <ol className="mt-3 space-y-1.5">
          {series.map((s, i) => (
            <li key={s.id} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${s.es_record ? 'fila-record bg-oro/10' : 'bg-fondo'}`}>
              <span className="w-5 text-xs text-suave">{i + 1}</span>
              <span className="flex-1 font-medium">
                {corporal ? (Number(s.peso_kg) > 0 ? `+${Number(s.peso_kg)} kg` : 'Sin lastre') : `${Number(s.peso_kg)} kg`} × {s.repeticiones}
              </span>
              {s.es_record && <Trophy size={15} className="text-oro" />}
              <span className="text-xs text-suave">{Math.round(cargaTotal(s) * (1 + s.repeticiones / 30))} kg est.</span>
              <button onClick={() => onBorrar(s)} aria-label="Borrar serie" className="text-suave/60 active:text-baja"><X size={15} /></button>
            </li>
          ))}
        </ol>
      )}

      {peso !== null && (
        <div className="mt-3 flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <span className="mb-1 block text-[10px] uppercase tracking-widest text-suave">{corporal ? 'Lastre (kg)' : 'Peso (kg)'}</span>
            <Stepper valor={peso} onCambio={setPeso} paso={pasoPeso(ejercicio.tipo)} max={500} decimales />
          </div>
          <div className="min-w-0 flex-1">
            <span className="mb-1 block text-[10px] uppercase tracking-widest text-suave">Repeticiones</span>
            <Stepper valor={reps} onCambio={setReps} paso={1} min={1} max={100} />
          </div>
          <button onClick={confirmar} disabled={enviando} aria-label="Guardar serie"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-oro text-fondo transition active:scale-95 disabled:opacity-50">
            <Check size={22} strokeWidth={2.5} />
          </button>
        </div>
      )}
      {corporal && <p className="mt-2 text-[11px] text-suave">Se suma tu peso corporal ({pesoCorporal} kg).</p>}
    </section>
  )
}
