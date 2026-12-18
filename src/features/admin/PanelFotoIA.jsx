import { useEffect, useState } from 'react'
import { Camera, CheckCircle2 } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { euros } from '../../config/monetizacion.js'
import { COSTE_FOTO } from '../nutricion/foto.js'
import Interruptor from '../../components/Interruptor.jsx'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import GraficaBarras from '../../components/graficas/GraficaBarras.jsx'

const usd = (x) => `${Number(x).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} $`

// Control de la comida por foto con IA: interruptor, modelo, límites, presupuesto y gasto real
export default function PanelFotoIA({ ajustes, guardar }) {
  const [b, setB] = useState(ajustes)
  const [uso, setUso] = useState(null)
  useEffect(() => setB(ajustes), [ajustes])
  useEffect(() => { supabase.rpc('resumen_ia').then(({ data }) => setUso(data)) }, [])

  const campos = ['foto_ia_gratis_dia', 'foto_ia_premium_dia', 'foto_ia_presupuesto_mes_cent']
  const cambiado = campos.some((k) => Number(b[k]) !== Number(ajustes[k]))
  const coste = COSTE_FOTO[ajustes.foto_ia_modelo] ?? COSTE_FOTO['claude-opus-5-5']
  const fotosMes = Math.floor((Number(b.foto_ia_presupuesto_mes_cent) / 100) / coste.usd)
  const gastadoCent = uso ? Number(uso.coste_mes_usd) * 100 : 0
  const pct = Math.min(100, ajustes.foto_ia_presupuesto_mes_cent ? (gastadoCent / ajustes.foto_ia_presupuesto_mes_cent) * 100 : 0)

  return (
    <section className="card p-5">
      <p className="eyebrow mb-3 flex items-center gap-2"><Camera size={13} /> Comida por foto con IA</p>
      <div className="flex items-start gap-3">
        <div className="flex-1"><p className="text-sm font-semibold">Activar para todos</p>
          <p className="text-xs text-suave">Apagado, solo tú (administrador) puedes probarla. Requiere la clave de Anthropic en Supabase.</p></div>
        <Interruptor activo={Boolean(ajustes.foto_ia_activa)} etiqueta="Comida por foto" onCambio={(v) => guardar({ foto_ia_activa: v })} />
      </div>

      <p className="mt-5 text-sm font-semibold">Modelo de IA</p>
      <div className="mt-2 space-y-2">
        {Object.entries(COSTE_FOTO).map(([k, m]) => (
          <button key={k} onClick={() => guardar({ foto_ia_modelo: k })}
            className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left ${ajustes.foto_ia_modelo === k ? 'border-oro bg-oro/10' : 'border-borde'}`}>
            <span className="flex-1"><b className="block text-sm">{m.nombre}</b><span className="text-[11px] text-suave">≈ {usd(m.usd)} por foto · 1.000 fotos ≈ {usd(m.usd * 1000)}</span></span>
            {ajustes.foto_ia_modelo === k && <CheckCircle2 size={18} className="text-oro" />}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        <Campo etiqueta="Fotos al día · plan gratis" type="number" inputMode="numeric" min={0} max={50} value={b.foto_ia_gratis_dia} onChange={(e) => setB({ ...b, foto_ia_gratis_dia: e.target.value })} />
        <Campo etiqueta="Fotos al día · Premium" type="number" inputMode="numeric" min={0} max={100} value={b.foto_ia_premium_dia} onChange={(e) => setB({ ...b, foto_ia_premium_dia: e.target.value })} />
        <Campo etiqueta={`Presupuesto máximo al mes (céntimos) · ${euros(Number(b.foto_ia_presupuesto_mes_cent) || 0)}`} type="number" inputMode="numeric" min={0} max={1000000}
          value={b.foto_ia_presupuesto_mes_cent} onChange={(e) => setB({ ...b, foto_ia_presupuesto_mes_cent: e.target.value })} />
        <p className="text-[11px] text-tenue">Con este presupuesto y el modelo elegido caben unas {fotosMes.toLocaleString('es-ES')} fotos al mes. Al llegar al tope, la foto se para sola hasta el mes siguiente (se cuenta 1 $ ≈ 1 €, así para un poco antes).</p>
        <Boton variante="borde" disabled={!cambiado} onClick={() => guardar(Object.fromEntries(campos.map((k) => [k, Number(b[k])])))}>Guardar límites</Boton>
      </div>

      {uso && (
        <div className="mt-5">
          <p className="text-sm font-semibold">Gasto de este mes</p>
          <div className="mt-2 barra"><span className={pct >= 90 ? 'bg-baja' : 'bg-oro'} style={{ width: `${pct}%` }} /></div>
          <p className="mt-1 text-[11px] text-suave">{usd(uso.coste_mes_usd)} de {euros(ajustes.foto_ia_presupuesto_mes_cent)} ({Math.round(pct)} %)</p>
          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            {[['hoy', 'hoy'], ['mes', 'este mes'], ['personas_mes', 'personas']].map(([k, t]) => (
              <div key={k} className="rounded-xl border border-white/5 bg-capa py-2.5"><p className="cifra text-xl">{uso[k]}</p><p className="text-[10px] text-suave">{t}</p></div>
            ))}
            <div className="rounded-xl border border-white/5 bg-capa py-2.5"><p className="cifra text-base leading-7">{usd(uso.coste_medio_usd)}</p><p className="text-[10px] text-suave">por foto</p></div>
          </div>
          {uso.por_dia?.length > 0 && (
            <div className="mt-3"><GraficaBarras datos={uso.por_dia.map((d) => ({ etiqueta: `Día ${Number(d.dia.slice(8))}`, valor: Number(d.usos) }))} unidad="fotos" alto={80} /></div>
          )}
        </div>
      )}
    </section>
  )
}
