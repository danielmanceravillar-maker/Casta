import { useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { fechaLocal } from '../../lib/calculos/progreso.js'
import GraficaLinea from '../../components/graficas/GraficaLinea.jsx'
import Boton from '../../components/Boton.jsx'
import Seccion from './Seccion.jsx'
import Fotos from './Fotos.jsx'

const MEDIDAS = [['cintura_cm', 'Cintura'], ['brazo_cm', 'Brazo'], ['pecho_cm', 'Pecho']]

export default function PestanaCuerpo({ datos, recargar }) {
  const { usuario } = useAuth()
  const { medidas, perfil } = datos
  const ultima = medidas[medidas.length - 1]
  const [form, setForm] = useState({ fecha: fechaLocal(), peso_kg: ultima?.peso_kg ?? perfil.peso_kg ?? '', cintura_cm: '', brazo_cm: '', pecho_cm: '' })
  const [msg, setMsg] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function guardar(e) {
    e.preventDefault()
    const peso = Number(form.peso_kg)
    if (!(peso >= 30 && peso <= 300)) return setMsg({ error: true, t: 'El peso debe estar entre 30 y 300 kg.' })
    setEnviando(true)
    const fila = { user_id: usuario.id, fecha: form.fecha, peso_kg: peso }
    for (const [k] of MEDIDAS) fila[k] = form[k] === '' ? null : Number(form[k])
    const { error } = await supabase.from('medidas_corporales').upsert(fila, { onConflict: 'user_id,fecha' })
    // El peso más reciente se usa para la fuerza relativa y los ejercicios de peso corporal
    if (!error && (!ultima || form.fecha >= ultima.fecha)) await supabase.from('perfiles').update({ peso_kg: peso }).eq('id', usuario.id)
    setEnviando(false)
    if (error) return setMsg({ error: true, t: error.message })
    setMsg({ t: 'Guardado.' })
    recargar()
  }

  const puntosPeso = medidas.filter((m) => m.peso_kg).map((m) => ({ fecha: m.fecha, valor: Number(m.peso_kg) }))
  const primera = (k) => medidas.find((m) => m[k] != null)?.[k]
  const actual = (k) => [...medidas].reverse().find((m) => m[k] != null)?.[k]

  return (
    <div className="space-y-4">
      <Seccion titulo="Registrar medidas">
        <form onSubmit={guardar} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Num etiqueta="Fecha" type="date" max={fechaLocal()} value={form.fecha} onChange={(v) => setForm({ ...form, fecha: v })} />
            <Num etiqueta="Peso (kg)" value={form.peso_kg} onChange={(v) => setForm({ ...form, peso_kg: v })} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {MEDIDAS.map(([k, t]) => <Num key={k} etiqueta={`${t} (cm)`} value={form[k]} placeholder="—" onChange={(v) => setForm({ ...form, [k]: v })} />)}
          </div>
          <Boton type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar'}</Boton>
          {msg && <p className={`text-sm ${msg.error ? 'text-baja' : 'text-progreso'}`}>{msg.t}</p>}
        </form>
      </Seccion>

      <Seccion titulo="Peso corporal">
        <GraficaLinea puntos={puntosPeso} />
        <p className="mt-3 text-xs text-suave">En CASTA el peso solo sirve para calcular tu fuerza relativa. Aquí no se premia subir ni bajar: lo importante es tu fuerza, tu constancia y tu salud.</p>
      </Seccion>

      <Seccion titulo="Medidas">
        {MEDIDAS.every(([k]) => actual(k) == null) ? <p className="text-sm text-suave">Añade tus medidas (opcional) para ver su evolución.</p> : (
          <table className="w-full text-sm">
            <thead><tr className="eyebrow"><th className="text-left font-normal">Medida</th><th className="text-right font-normal">Inicio</th><th className="text-right font-normal">Ahora</th></tr></thead>
            <tbody>
              {MEDIDAS.map(([k, t]) => (
                <tr key={k} className="border-t border-borde"><td className="py-2">{t}</td>
                  <td className="text-right text-suave">{primera(k) ?? '—'}</td><td className="text-right font-titulo font-semibold">{actual(k) ?? '—'} {actual(k) != null && 'cm'}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </Seccion>

      <Fotos fotos={datos.fotos} recargar={recargar} />
    </div>
  )
}

function Num({ etiqueta, onChange, type = 'number', ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] text-suave">{etiqueta}</span>
      <input type={type} inputMode={type === 'number' ? 'decimal' : undefined} step="0.1" {...props} onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full min-w-0 rounded-xl border border-borde bg-capa px-3 text-base text-texto outline-none focus:border-oro/70 focus:ring-4 focus:ring-oro/10" />
    </label>
  )
}
