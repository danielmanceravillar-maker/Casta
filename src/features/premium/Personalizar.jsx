import { useState } from 'react'
import { Palette, Check, Lock } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { usePlan } from '../../lib/plan.jsx'
import { TEMAS, INSIGNIAS } from '../../config/monetizacion.js'
import Recompensado from '../anuncios/Recompensado.jsx'

// Temas e insignias (Premium). Con anuncios recompensados, un gratuito puede probar un tema 24 h.
export default function Personalizar() {
  const { usuario } = useAuth()
  const { verPremium, puede, perfil, tema, cambiarPerfil, ajustes, premium, temaPrestado } = usePlan()
  const [error, setError] = useState(null)
  if (!verPremium && !puede('temas')) return null
  const permitido = puede('temas')

  async function guardar(cambios) {
    setError(null)
    const { error: e } = await supabase.from('perfiles').update(cambios).eq('id', usuario.id)
    if (e) setError(e.message); else cambiarPerfil(cambios)
  }

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-oro/10 text-oro"><Palette size={18} /></span>
        <div><h2 className="font-titulo text-lg font-semibold leading-tight">Personalizar</h2>
          <p className="mt-0.5 text-xs text-suave">{permitido ? 'Elige el acabado de tu app y tu insignia.' : 'Temas e insignias son de CASTA Premium.'}</p></div>
      </div>
      <p className="eyebrow mb-2">Tema</p>
      <div className="grid grid-cols-5 gap-2">
        {TEMAS.map((t) => {
          const activo = tema === t.clave
          const bloqueado = !permitido && t.clave !== 'oro'
          return (
            <button key={t.clave} onClick={() => !bloqueado && guardar({ tema: t.clave })} aria-label={`Tema ${t.nombre}`} aria-pressed={activo}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-[10px] transition ${activo ? 'border-oro bg-oro/10' : 'border-borde bg-capa'} ${bloqueado ? 'opacity-50' : ''}`}>
              <span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: `linear-gradient(160deg, #fff6, ${t.color} 45%, #0006)` }}>
                {activo ? <Check size={15} strokeWidth={3} className="text-black/70" /> : bloqueado ? <Lock size={12} className="text-black/60" /> : null}
              </span>
              {t.nombre}
            </button>
          )
        })}
      </div>
      {!premium && ajustes.recompensados_activos && (
        <div className="mt-3">{temaPrestado
          ? <p className="text-xs text-suave">Estás probando el tema {TEMAS.find((t) => t.clave === temaPrestado.tema)?.nombre} hasta las {new Date(temaPrestado.hasta).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}.</p>
          : <Recompensado />}</div>
      )}
      <p className="eyebrow mb-2 mt-5">Insignia junto a tu alias</p>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => permitido && guardar({ insignia: null })} className={`pildora border px-3 py-1.5 ${!perfil?.insignia ? 'border-oro bg-oro/10 text-texto' : 'border-borde text-suave'}`}>Ninguna</button>
        {INSIGNIAS.map((i) => (
          <button key={i.clave} disabled={!permitido} onClick={() => guardar({ insignia: i.clave })}
            className={`pildora border px-3 py-1.5 disabled:opacity-50 ${perfil?.insignia === i.clave ? 'border-oro bg-oro/10 text-texto' : 'border-borde text-suave'}`}>{i.emoji} {i.nombre}</button>
        ))}
      </div>
      {error && <p className="mt-3 text-sm text-baja">{error}</p>}
    </section>
  )
}
