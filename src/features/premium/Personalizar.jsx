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
      <div className="grid grid-cols-2 gap-2.5">
        {TEMAS.map((t) => {
          const activo = tema === t.clave
          const bloqueado = !permitido && t.clave !== 'oro'
          return (
            <button key={t.clave} data-tema={t.clave} onClick={() => !bloqueado && guardar({ tema: t.clave })} aria-label={`Tema ${t.nombre}`} aria-pressed={activo}
              className={`tema-muestra relative overflow-hidden rounded-2xl border p-2.5 text-left ${activo ? 'border-oro shadow-[0_0_0_3px_rgba(var(--oro-rgb),.18)]' : 'border-white/[.06]'} ${t.clave === 'platino' ? 'col-span-2' : ''}`}>
              <div className="card-oro px-3 py-2.5">
                <p className="text-[8px] font-semibold uppercase tracking-[.18em] text-oro/80">Tu semana</p>
                <p className="cifra texto-oro mt-1 text-[28px]">458</p>
                <div className="barra mt-2 h-1"><span className="bg-oro" style={{ width: '62%' }} /></div>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span><b className="block text-[13px] text-texto">{t.nombre}</b><span className="text-[10px] text-suave">{t.lema}</span></span>
                <span className={`grid h-6 w-6 place-items-center rounded-full ${activo ? 'bg-oro text-fondo' : 'border border-white/10 text-suave'}`}>
                  {activo ? <Check size={13} strokeWidth={3} /> : bloqueado ? <Lock size={11} /> : null}</span>
              </div>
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
