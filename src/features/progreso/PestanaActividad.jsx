import { useState } from 'react'
import { Info } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { fechaLocal, sumarDias, kcalPorPasos } from '../../lib/calculos/progreso.js'
import GraficaBarras from '../../components/graficas/GraficaBarras.jsx'
import { fechaCorta } from '../../components/graficas/GraficaLinea.jsx'
import Boton from '../../components/Boton.jsx'
import Seccion from './Seccion.jsx'
import ConectarSalud from './ConectarSalud.jsx'

export default function PestanaActividad({ datos, recargar }) {
  const { usuario } = useAuth()
  const { actividad, entrenos, perfil } = datos
  const hoy = fechaLocal()
  const de = (f) => actividad.find((a) => a.fecha === f)
  const [fecha, setFecha] = useState(hoy)
  const actual = de(fecha)
  const [form, setForm] = useState({ pasos: actual?.pasos ?? '', horas_sueno: actual?.horas_sueno ?? '', calidad_sueno: actual?.calidad_sueno ?? null })
  const [msg, setMsg] = useState(null)
  const [csv, setCsv] = useState(false)

  function cambiarFecha(f) {
    setFecha(f)
    const a = de(f)
    setForm({ pasos: a?.pasos ?? '', horas_sueno: a?.horas_sueno ?? '', calidad_sueno: a?.calidad_sueno ?? null })
  }

  async function guardar(e) {
    e.preventDefault()
    const pasos = form.pasos === '' ? null : Math.round(Number(form.pasos))
    const sueno = form.horas_sueno === '' ? null : Number(form.horas_sueno)
    if (pasos !== null && (pasos < 0 || pasos > 150000)) return setMsg({ error: true, t: 'Los pasos deben estar entre 0 y 150.000.' })
    if (sueno !== null && (sueno < 0 || sueno > 24)) return setMsg({ error: true, t: 'Las horas de sueño deben estar entre 0 y 24.' })
    const { error } = await supabase.from('actividad_diaria').upsert({
      user_id: usuario.id, fecha, pasos, horas_sueno: sueno, calidad_sueno: form.calidad_sueno,
      kcal_quemadas_estimadas: pasos !== null ? kcalPorPasos(pasos, perfil.peso_kg) : null, origen: 'manual',
    }, { onConflict: 'user_id,fecha' })
    if (error) return setMsg({ error: true, t: error.message })
    setMsg({ t: 'Guardado.' }); recargar()
  }

  // Últimos 14 días
  const dias = Array.from({ length: 14 }, (_, i) => sumarDias(hoy, i - 13))
  const kcalEntreno = (f) => entrenos.filter((e) => e.fecha === f).reduce((t, e) => t + (e.kcal_estimadas ?? 0), 0)
  const pasos = dias.map((f) => ({ fecha: f, valor: Number(de(f)?.pasos ?? 0) }))
  const sueno = dias.map((f) => ({ fecha: f, valor: Number(de(f)?.horas_sueno ?? 0) }))
  const kcal = dias.map((f) => ({ fecha: f, valor: Number(de(f)?.kcal_quemadas_estimadas ?? 0) + kcalEntreno(f) }))
  const etiqueta = (d) => fechaCorta(d.fecha)

  return (
    <div className="space-y-4">
      <ConectarSalud alSincronizar={recargar} />
      <Seccion titulo="Registrar actividad">
        <form onSubmit={guardar} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Día" type="date" max={hoy} value={fecha} onChange={cambiarFecha} />
            <Campo etiqueta="Pasos" value={form.pasos} placeholder="8000" onChange={(v) => setForm({ ...form, pasos: v })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Horas de sueño (opcional)" value={form.horas_sueno} placeholder="7,5" step="0.5" onChange={(v) => setForm({ ...form, horas_sueno: v })} />
            <div>
              <span className="mb-1 block text-[11px] text-suave">Calidad (opcional)</span>
              <div className="flex h-12 items-center justify-between rounded-xl border border-borde bg-capa px-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} onClick={() => setForm({ ...form, calidad_sueno: form.calidad_sueno === n ? null : n })}
                    className={`text-lg ${form.calidad_sueno >= n ? 'text-oro' : 'text-borde'}`} aria-label={`Calidad ${n}`}>★</button>
                ))}
              </div>
            </div>
          </div>
          <Boton type="submit">Guardar</Boton>
          {msg && <p className={`text-sm ${msg.error ? 'text-baja' : 'text-progreso'}`}>{msg.t}</p>}
        </form>
        <button onClick={() => setCsv(!csv)} className="mt-3 text-xs text-oro underline">Importar varios días a la vez</button>
        {csv && <Importar userId={usuario.id} peso={perfil.peso_kg} alTerminar={() => { setCsv(false); recargar() }} />}
      </Seccion>

      <Seccion titulo="Pasos" extra={<span className="text-[11px] text-suave">14 días</span>}>
        <GraficaBarras datos={pasos} unidad="pasos" etiqueta={etiqueta} />
      </Seccion>

      <Seccion titulo="Calorías quemadas" extra={<span className="rounded-full bg-borde px-2 py-0.5 text-[10px] text-suave">ESTIMACIÓN</span>}>
        <GraficaBarras datos={kcal} unidad="kcal" etiqueta={etiqueta} />
        <p className="mt-3 flex gap-2 text-xs text-suave"><Info size={14} className="shrink-0" />
          Es una estimación calculada con tus pasos, la duración de tus entrenos y tu peso. No es una medición real. Cuando exista la app del móvil se conectará con Apple Salud y Google Health Connect.</p>
      </Seccion>

      <Seccion titulo="Sueño" extra={<span className="text-[11px] text-suave">opcional</span>}>
        <GraficaBarras datos={sueno} unidad="horas" etiqueta={etiqueta} formatoValor={(v) => String(v).replace('.', ',')} />
        <p className="mt-3 text-xs text-suave">Descansar bien también es entrenar: entre 7 y 9 horas ayuda a recuperar y a ganar fuerza.</p>
      </Seccion>
    </div>
  )
}

// Pegar varias líneas "fecha;pasos;horas de sueño" (por ejemplo, copiadas de otra app o de una hoja de cálculo)
function Importar({ userId, peso, alTerminar }) {
  const [texto, setTexto] = useState('')
  const [msg, setMsg] = useState(null)
  async function importar() {
    const filas = []
    for (const linea of texto.split('\n').map((l) => l.trim()).filter(Boolean)) {
      const [f, p, s] = linea.split(/[;,\t]/).map((x) => x?.trim())
      const fecha = /^\d{2}\/\d{2}\/\d{4}$/.test(f) ? f.split('/').reverse().join('-') : f
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return setMsg(`Fecha no válida: "${f}". Usa 2026-12-18 o 18/12/2026.`)
      const pasos = p ? Math.round(Number(p.replace(/\./g, ''))) : null
      filas.push({ user_id: userId, fecha, pasos, horas_sueno: s ? Number(s.replace(',', '.')) : null, kcal_quemadas_estimadas: pasos != null ? kcalPorPasos(pasos, peso) : null, origen: 'importado' })
    }
    if (!filas.length) return setMsg('Pega al menos una línea.')
    const { error } = await supabase.from('actividad_diaria').upsert(filas, { onConflict: 'user_id,fecha' })
    if (error) return setMsg(error.message)
    alTerminar()
  }
  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs text-suave">Una línea por día: <code className="text-texto">fecha;pasos;horas de sueño</code></p>
      <textarea rows={4} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={'17/12/2026;9500;7,5\n18/12/2026;11200;8'}
        className="w-full rounded-xl border border-borde bg-capa p-3 font-mono outline-none focus:border-oro focus:ring-4 focus:ring-oro/10" />
      <Boton type="button" variante="borde" onClick={importar}>Importar</Boton>
      {msg && <p className="text-sm text-baja">{msg}</p>}
    </div>
  )
}

function Campo({ etiqueta, onChange, type = 'number', ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] text-suave">{etiqueta}</span>
      <input type={type} inputMode={type === 'number' ? 'decimal' : undefined} {...props} onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full min-w-0 rounded-xl border border-borde bg-capa px-3 text-base text-texto outline-none focus:border-oro/70 focus:ring-4 focus:ring-oro/10" />
    </label>
  )
}
