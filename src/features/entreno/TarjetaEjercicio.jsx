import { useEffect, useState } from 'react'
import { Check, Trophy, X } from 'lucide-react'
import Stepper from '../../components/Stepper.jsx'
import { pasoPeso, valoresIniciales, cargaTotal } from '../../lib/calculos/entreno.js'
import { ultimaSerie } from './api.js'

// Un ejercicio dentro del entreno. Registrar una serie = como mucho 3 toques:
// los valores vienen ya rellenos con la serie anterior, se ajustan con −/+ y se guarda con el botón grande.
export default function TarjetaEjercicio({ ejercicio, series, pesoCorporal, onAnadir, onBorrar, numero }) {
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
  const hayRecord = series.some((s) => s.es_record)
  return (
    <section className={`animar-entrada overflow-hidden ${hayRecord ? 'card-oro' : 'card'}`}>
      <header className="flex items-center gap-3 px-4 pt-4">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/[.05] font-titulo text-sm font-bold text-suave">{numero}</span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-titulo text-[18px] font-semibold leading-tight">{ejercicio.nombre}</h3>
          <p className="text-[11.5px] capitalize text-suave">{ejercicio.grupo_muscular}{series.length ? ` · ${series.length} ${series.length === 1 ? 'serie' : 'series'}` : ''}</p>
        </div>
        {hayRecord && <span className="pildora bg-oro text-fondo"><Trophy size={11} strokeWidth={2.5} /> Récord</span>}
      </header>

      {series.length > 0 && (
        <ol className="mt-3 border-y border-borde bg-black/20">
          {series.map((s, i) => (
            <li key={s.id} className={`flex items-center gap-3 px-4 py-2.5 text-sm ${i ? 'border-t border-white/[.04]' : ''} ${s.es_record ? 'fila-record bg-oro/[.07]' : ''}`}>
              <span className="w-5 text-center font-titulo text-xs font-bold text-tenue">{i + 1}</span>
              <span className="flex-1 font-titulo text-[16px] font-semibold tracking-[-0.02em]">
                {corporal ? (Number(s.peso_kg) > 0 ? `+${Number(s.peso_kg)}` : 'Sin lastre') : Number(s.peso_kg)}
                {(!corporal || Number(s.peso_kg) > 0) && <span className="text-xs font-medium text-suave"> kg</span>}
                <span className="mx-1.5 text-tenue">×</span>{s.repeticiones}
              </span>
              {s.es_record && <Trophy size={14} className="text-oro" />}
              <span className="text-[11px] text-tenue">{Math.round(cargaTotal(s) * (1 + s.repeticiones / 30))} kg 1RM</span>
              <button onClick={() => onBorrar(s)} aria-label="Borrar serie" className="-mr-1 grid h-8 w-8 place-items-center rounded-lg text-tenue active:text-baja"><X size={15} /></button>
            </li>
          ))}
        </ol>
      )}

      {peso !== null && (
        <div className="p-4">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[.14em] text-suave">{corporal ? 'Lastre · kg' : 'Peso · kg'}</span>
              <Stepper grande valor={peso} onCambio={setPeso} paso={pasoPeso(ejercicio.tipo)} max={500} decimales />
            </div>
            <div>
              <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[.14em] text-suave">Repeticiones</span>
              <Stepper grande valor={reps} onCambio={setReps} paso={1} min={1} max={100} />
            </div>
          </div>
          <button onClick={confirmar} disabled={enviando} aria-label="Guardar serie"
            className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-oro text-[15px] font-bold text-fondo shadow-[0_12px_30px_-14px_rgba(var(--oro-rgb),.7)] disabled:opacity-50">
            <Check size={21} strokeWidth={2.8} /> Guardar serie {series.length + 1}
          </button>
          {corporal && <p className="mt-2 text-center text-[11px] text-suave">Se suma tu peso corporal ({pesoCorporal} kg).</p>}
        </div>
      )}
    </section>
  )
}
