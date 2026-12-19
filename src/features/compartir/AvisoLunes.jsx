import { useEffect, useState } from 'react'
import { Share2, X } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import { supabase } from '../../lib/supabase.js'
import { esLunes, semanaCerrada } from './api.js'
import TarjetaSemanal from './TarjetaSemanal.jsx'

// Los lunes, en el inicio: "Tu semana está lista para compartir"
export default function AvisoLunes() {
  const { usuario } = useAuth()
  const semana = semanaCerrada()
  const clave = `casta.tarjeta.${semana}`
  const [total, setTotal] = useState(null)
  const [abierta, setAbierta] = useState(false)
  const [oculto, setOculto] = useState(() => localStorage.getItem(clave) === 'oculta')

  useEffect(() => {
    if (!esLunes() || oculto) return
    supabase.from('puntuaciones_semanales').select('total').eq('user_id', usuario.id).eq('semana_inicio', semana).maybeSingle()
      .then(({ data }) => setTotal(data?.total ?? null))
  }, [usuario.id, semana, oculto])

  if (!esLunes() || oculto || total === null) return null
  return (
    <>
      <section className="card-oro animar-entrada relative flex items-center gap-3 p-4">
        <span className="icono-chip h-11 w-11 shrink-0 text-oro"><Share2 size={19} /></span>
        <button onClick={() => setAbierta(true)} className="min-w-0 flex-1 text-left">
          <span className="block font-semibold">Tu semana está lista</span>
          <span className="block text-xs text-suave">{total} puntos. Compártela en tu historia.</span>
        </button>
        <button onClick={() => setAbierta(true)} className="rounded-full bg-oro px-3.5 py-2 text-xs font-semibold text-fondo">Ver</button>
        <button aria-label="Ocultar" onClick={() => { localStorage.setItem(clave, 'oculta'); setOculto(true) }} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center text-tenue"><X size={14} /></button>
      </section>
      {abierta && <TarjetaSemanal onCerrar={() => setAbierta(false)} />}
    </>
  )
}
