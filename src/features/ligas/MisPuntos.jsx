import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Trophy } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import { supabase } from '../../lib/supabase.js'
import BarraPilares from './BarraPilares.jsx'
import Desglose from './Desglose.jsx'
import { PILARES } from './pilares.js'
import { semanaActual } from './fechas.js'
import { recalcularPuntos } from './api.js'
import { Contador } from '../../lib/ui/contar.jsx'

// Tarjeta héroe "Tu semana": la cifra que importa, en grande. Toca para ver el desglose.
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
  if (p === undefined) return <div className="esqueleto h-[212px]" />
  const dia = (new Date().getDay() + 6) % 7 // 0 = lunes
  return (
    <>
      <section className="card-oro relative overflow-hidden p-5">
        <button onClick={() => p && setAbierto(true)} className="block w-full text-left active:!scale-100">
          <div className="flex items-start justify-between">
            <p className="eyebrow text-oro/90">Tu semana</p>
            <p className="text-[11px] font-medium text-suave">Quedan {7 - dia} {7 - dia === 1 ? 'día' : 'días'}</p>
          </div>
          <p className="mt-3 flex items-baseline gap-2">
            <Contador valor={p?.total ?? 0} className="cifra texto-oro text-[64px]" />
            <span className="text-sm font-medium text-suave">/ 1000 pts</span>
          </p>
          <div className="mt-4"><BarraPilares p={p} alto="h-2.5" /></div>
          <div className="mt-4 grid grid-cols-4 gap-2">
            {PILARES.map((pl) => (
              <div key={pl.clave}>
                <p className="flex items-center gap-1 text-[10.5px] font-medium text-suave"><span className="h-1.5 w-1.5 rounded-full" style={{ background: pl.color }} />{pl.texto}</p>
                <p className="mt-0.5 font-titulo text-[15px] font-bold">{Math.round(p?.[pl.clave] ?? 0)}<span className="text-[10px] font-medium text-tenue">/{pl.max}</span></p>
              </div>
            ))}
          </div>
        </button>
        <div className="divisor mt-4" />
        <Link to="/ligas" className="mt-3 flex items-center gap-2 text-[13px] font-semibold text-texto/90">
          <Trophy size={15} className="text-oro" /> <span className="flex-1">{p ? 'Ver el desglose en tus ligas' : 'Entrena esta semana para empezar a sumar'}</span> <ChevronRight size={16} className="text-suave" />
        </Link>
      </section>
      {abierto && <Desglose alias={alias} p={p} onCerrar={() => setAbierto(false)} />}
    </>
  )
}
