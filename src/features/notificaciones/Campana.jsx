import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Dumbbell, Utensils, CalendarCheck, Trophy, Info } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import Hoja from '../../components/Hoja.jsx'
import { haceCuanto } from '../ligas/fechas.js'

const ICONOS = { entreno: Dumbbell, comida: Utensils, semana: CalendarCheck, liga: Trophy }

// Campana de la cabecera: avisos dentro de la app (también llegan aunque no se activen los avisos del móvil)
export default function Campana() {
  const [lista, setLista] = useState([])
  const [abierta, setAbierta] = useState(false)
  const navegar = useNavigate()

  async function cargar() {
    const { data } = await supabase.from('notificaciones').select('*').order('creado_en', { ascending: false }).limit(30)
    setLista(data ?? [])
  }
  useEffect(() => {
    cargar()
    const alVolver = () => document.visibilityState === 'visible' && cargar()
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [])

  const sinLeer = lista.filter((n) => !n.leida).length

  async function abrir() {
    setAbierta(true)
    if (sinLeer) {
      await supabase.from('notificaciones').update({ leida: true }).eq('leida', false)
      setTimeout(() => setLista((l) => l.map((n) => ({ ...n, leida: true }))), 1500)
    }
  }

  return (
    <>
      <button onClick={abrir} aria-label={sinLeer ? `Avisos: ${sinLeer} sin leer` : 'Avisos'}
        className="relative grid h-10 w-10 place-items-center rounded-full text-suave hover:text-texto">
        <Bell size={20} />
        {sinLeer > 0 && (
          <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-baja px-1 text-[10px] font-bold text-texto">{sinLeer > 9 ? '9+' : sinLeer}</span>
        )}
      </button>

      {abierta && (
        <Hoja titulo="Avisos" onCerrar={() => setAbierta(false)}>
          {lista.length === 0 ? (
            <div className="py-10 text-center">
              <Bell size={32} className="mx-auto text-borde" />
              <p className="mt-3 text-sm text-suave">Aún no tienes avisos.</p>
              <button onClick={() => { setAbierta(false); navegar('/ajustes') }} className="mt-4 text-sm font-semibold text-oro">Configurar recordatorios</button>
            </div>
          ) : (
            <ul className="space-y-2 pb-2">
              {lista.map((n) => {
                const I = ICONOS[n.tipo] ?? Info
                return (
                  <li key={n.id}>
                    <button onClick={() => { setAbierta(false); if (n.url) navegar(n.url) }}
                      className={`flex w-full gap-3 rounded-2xl border p-4 text-left ${n.leida ? 'border-borde bg-fondo' : 'border-oro/40 bg-oro/5'}`}>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-tarjeta text-oro"><I size={18} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{n.titulo}</span>
                        {n.cuerpo && <span className="mt-0.5 block text-xs text-suave">{n.cuerpo}</span>}
                        <span className="mt-1 block text-[11px] text-suave/70">{haceCuanto(n.creado_en)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Hoja>
      )}
    </>
  )
}
