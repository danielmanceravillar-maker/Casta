import { useEffect, useState } from 'react'
import { HeartPulse, RefreshCw, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import { esNativa } from '../../lib/nativo.js'
import { nombreSalud, pedirPermisoSalud, saludConectada, saludDisponible, sincronizarSalud } from '../../lib/salud.js'
import { haceCuanto } from '../ligas/fechas.js'
import Boton from '../../components/Boton.jsx'

// Tarjeta para conectar Apple Salud (iPhone) o Health Connect (Android). Solo aparece en la app nativa.
export default function ConectarSalud({ alSincronizar }) {
  const { usuario } = useAuth()
  const [disp, setDisp] = useState(null)
  const [conectada, setConectada] = useState(saludConectada())
  const [estado, setEstado] = useState(null)
  useEffect(() => { if (esNativa()) saludDisponible().then(setDisp) }, [])
  if (!esNativa() || !disp) return null
  const nombre = nombreSalud()

  async function sincronizar() {
    setEstado({ t: 'Importando…' })
    try { const n = await sincronizarSalud(usuario.id); setEstado({ ok: true, t: `Listo: ${n} días actualizados.` }); alSincronizar?.() } catch (e) { setEstado({ error: true, t: e.message }) }
  }
  async function conectar() {
    try {
      const ok = await pedirPermisoSalud()
      if (!ok.length) return setEstado({ error: true, t: `No has dado permiso. Puedes cambiarlo en los ajustes de ${nombre}.` })
      setConectada(true); await sincronizar()
    } catch (e) { setEstado({ error: true, t: e.message }) }
  }

  if (!disp.disponible) {
    return <p className="card p-4 text-xs text-suave">{nombre} no está disponible en este móvil{nombre === 'Health Connect' ? ': instálalo desde Google Play para importar tus pasos.' : '.'}</p>
  }
  const ultima = localStorage.getItem('casta.salud.ultima')
  return (
    <section className="card p-5">
      <div className="flex items-center gap-3">
        <span className="icono-chip h-11 w-11 text-baja"><HeartPulse size={20} /></span>
        <div className="flex-1">
          <p className="font-semibold">{nombre}</p>
          <p className="text-xs text-suave">{conectada ? (ultima ? `Actualizado ${haceCuanto(ultima)}` : 'Conectado') : 'Importa tus pasos, calorías activas y sueño automáticamente.'}</p>
        </div>
        {conectada && <CheckCircle2 size={18} className="text-progreso" />}
      </div>
      {conectada
        ? <Boton variante="borde" className="mt-4" onClick={sincronizar}><RefreshCw size={15} /> Importar ahora</Boton>
        : <Boton className="mt-4" onClick={conectar}>Conectar {nombre}</Boton>}
      <p className="mt-2 text-[11px] text-tenue">Solo leemos pasos, calorías activas y horas de sueño de los últimos 7 días. Nunca escribimos en {nombre}. Se desconecta desde sus ajustes.</p>
      {estado && <p className={`mt-2 text-xs ${estado.error ? 'text-baja' : estado.ok ? 'text-progreso' : 'text-suave'}`}>{estado.t}</p>}
    </section>
  )
}
