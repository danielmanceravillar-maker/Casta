import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import { supabase } from '../../lib/supabase.js'
import BarraPilares from './BarraPilares.jsx'
import Desglose from './Desglose.jsx'
import { semanaActual } from './fechas.js'
import { recalcularPuntos } from './api.js'

// Tarjeta "Tus puntos esta semana" para Mi progreso (toca para ver el desglose)
export default function MisPuntos({ alias }) {
  const userId = useAuth().usuario.id
  const [p, setP] = useState(undefined)
  const [abierto, setAbierto] = useState(false)
  useEffect(() => {
    let vivo = true
    const leer = () => supabase.from('puntuaciones_semanales').select('*').eq('user_id', userId).eq('semana_inicio', semanaActual()).maybeSingle()
      .then(({ data }) => vivo && setP(data ?? null))
    leer(); recalcularPuntos().then(leer)
    return () => { vivo = false }
  }, [userId])
  if (p === undefined) return null
  return (
    <>
      <section className="animar-entrada rounded-2xl border border-borde bg-tarjeta p-5">
        <button onClick={() => p && setAbierto(true)} className="w-full text-left">
          <div className="flex items-baseline justify-between">
            <p className="text-xs uppercase tracking-widest text-suave">Tus puntos esta semana</p>
            <p className="font-titulo text-2xl font-bold text-oro">{p?.total ?? 0}<span className="text-xs font-normal text-suave"> / 1000</span></p>
          </div>
          <div className="mt-3"><BarraPilares p={p} /></div>
          <p className="mt-2 text-[11px] text-suave">{p ? 'Toca para ver de dónde salen.' : 'Entrena esta semana para empezar a sumar.'}</p>
        </button>
        <Link to="/ligas" className="mt-3 flex items-center justify-between border-t border-borde pt-3 text-sm text-ligas">Ver mis ligas <ChevronRight size={16} /></Link>
      </section>
      {abierto && <Desglose alias={alias} p={p} onCerrar={() => setAbierto(false)} />}
    </>
  )
}
