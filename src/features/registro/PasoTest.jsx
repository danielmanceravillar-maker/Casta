import { useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { EJERCICIOS_TEST, REPS_MIN, REPS_MAX, rmDeSerie, validarSerie, fuerzaRelativa } from '../../lib/calculos/fuerza.js'
import Opciones from '../../components/Opciones.jsx'
import Pie from './Pie.jsx'
import { PENDIENTE } from '../ligas/pendiente.js'

// Paso 5 · Test de fuerza con la MEJOR SERIE RECIENTE (3 a 10 repeticiones).
// Nunca pedimos probar un máximo de una repetición: el 1RM se estima con Epley.
export default function PasoTest({ perfil, guardar, atras, setResultado, terminar, permitirAplazar }) {
  const { usuario } = useAuth()
  const pesoCorporal = Number(perfil.peso_kg)
  const [quinto, setQuinto] = useState('dominadas') // dominadas o remo
  const [series, setSeries] = useState({}) // { clave: { carga, repeticiones, noLoHago } }
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const lista = EJERCICIOS_TEST.filter((e) => ['sentadilla', 'banca', 'muerto', 'militar', quinto].includes(e.clave))
  // Quien llega con un enlace de invitación puede entrar ya y hacer el test durante su primera semana
  const puedeAplazar = (permitirAplazar ?? Boolean(localStorage.getItem(PENDIENTE))) && !perfil.test_completado_en && terminar
  async function aplazar() {
    setEnviando(true); setError(null)
    const { data, error: e } = await supabase.from('perfiles')
      .update({ test_aplazado_en: new Date().toISOString(), registro_completo: true }).eq('id', usuario.id).select().single()
    setEnviando(false)
    if (e) return setError(e.message)
    terminar(data)
  }
  const cambiar = (clave, campo, valor) => setSeries((s) => ({ ...s, [clave]: { ...s[clave], [campo]: valor } }))

  async function enviar(e) {
    e.preventDefault()
    setError(null)
    const hechos = lista.filter((ej) => !series[ej.clave]?.noLoHago)
    if (hechos.length === 0) return setError('Rellena al menos un ejercicio.')
    for (const ej of hechos) {
      const fallo = validarSerie(ej, series[ej.clave] ?? {}, pesoCorporal, perfil.sexo)
      if (fallo) return setError(`${ej.nombre}: ${fallo}`)
    }
    setEnviando(true)

    // Buscamos los ejercicios en la base de datos por su nombre
    const { data: ejerciciosBD, error: e1 } = await supabase.from('ejercicios').select('id, nombre')
      .in('nombre', hechos.map((ej) => ej.nombre))
    if (e1) { setEnviando(false); return setError(e1.message) }
    const idDe = Object.fromEntries(ejerciciosBD.map((x) => [x.nombre, x.id]))

    const filas = hechos.map((ej) => ({
      user_id: usuario.id,
      ejercicio_id: idDe[ej.nombre],
      peso_kg: Number(series[ej.clave].carga) || 0,
      peso_corporal_kg: ej.pesoCorporal ? pesoCorporal : null,
      repeticiones: Number(series[ej.clave].repeticiones),
    }))
    const { error: e2 } = await supabase.from('tests_fuerza').insert(filas)
    if (e2) { setEnviando(false); return setError(e2.message) }

    // Primer registro de peso corporal (para la gráfica de Mi progreso)
    await supabase.from('medidas_corporales').upsert({ user_id: usuario.id, peso_kg: pesoCorporal }, { onConflict: 'user_id,fecha' })

    const rms = Object.fromEntries(hechos.map((ej) => [ej.clave, rmDeSerie(ej, series[ej.clave], pesoCorporal)]))
    const fr = fuerzaRelativa(rms, pesoCorporal, perfil.sexo)
    setResultado({ rms, fuerzaRelativa: fr, ejercicios: hechos })
    setError(await guardar({ fuerza_relativa_base: fr, test_completado_en: new Date().toISOString() }))
    setEnviando(false)
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
      <div>
        <h1 className="font-titulo text-[30px] font-bold leading-tight">Tu punto de partida</h1>
        <p className="mt-1 text-sm text-suave">
          Escribe tu <b className="text-texto">mejor serie reciente</b> de cada ejercicio, de {REPS_MIN} a {REPS_MAX} repeticiones.
          No hace falta que pruebes tu máximo: lo calculamos nosotros.
        </p>
      </div>

      <Opciones etiqueta="Quinto ejercicio" valor={quinto} onCambio={setQuinto}
        opciones={[{ valor: 'dominadas', texto: 'Dominadas' }, { valor: 'remo', texto: 'Remo con barra' }]} />

      {lista.map((ej) => {
        const s = series[ej.clave] ?? {}
        const rm = !s.noLoHago && s.repeticiones >= REPS_MIN && s.repeticiones <= REPS_MAX ? rmDeSerie(ej, s, pesoCorporal) : 0
        return (
          <div key={ej.clave} className={`card p-4 transition ${s.noLoHago ? 'opacity-50' : ''}`}>
            <div className="flex items-center justify-between">
              <p className="font-semibold">{ej.nombre}</p>
              <label className="flex items-center gap-2 text-xs text-suave">
                <input type="checkbox" className="accent-[var(--color-oro)]" checked={!!s.noLoHago}
                  onChange={(e) => cambiar(ej.clave, 'noLoHago', e.target.checked)} /> No lo hago
              </label>
            </div>
            {!s.noLoHago && (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <Numero etiqueta={ej.pesoCorporal ? 'Lastre (kg, 0 si nada)' : 'Peso (kg)'} valor={s.carga}
                    onCambio={(v) => cambiar(ej.clave, 'carga', v)} paso="0.5" />
                  <Numero etiqueta="Repeticiones" valor={s.repeticiones} onCambio={(v) => cambiar(ej.clave, 'repeticiones', v)}
                    paso="1" min={REPS_MIN} max={REPS_MAX} />
                </div>
                {ej.pesoCorporal && <p className="mt-2 text-xs text-suave">Contamos tu peso corporal ({pesoCorporal} kg) + el lastre.</p>}
                {rm > 0 && <p className="mt-2 text-sm text-suave">Máximo estimado: <b className="font-titulo text-oro">{rm} kg</b></p>}
              </>
            )}
          </div>
        )
      })}
      <Pie atras={atras} enviando={enviando} error={error} texto="Calcular mi fuerza" />
      {puedeAplazar && (
        <button type="button" onClick={aplazar} disabled={enviando} className="w-full rounded-xl border border-borde py-3 text-sm text-suave active:text-texto">
          Ahora no: entrar a la liga y hacerlo esta semana
        </button>
      )}
    </form>
  )
}

function Numero({ etiqueta, valor, onCambio, paso, min = 0, max }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-suave">{etiqueta}</span>
      <input type="number" inputMode="decimal" step={paso} min={min} max={max} value={valor ?? ''}
        onChange={(e) => onCambio(e.target.value)}
        className="h-12 w-full min-w-0 rounded-xl border border-borde bg-capa px-3 text-base text-texto outline-none focus:border-oro/70 focus:ring-4 focus:ring-oro/10" />
    </label>
  )
}
