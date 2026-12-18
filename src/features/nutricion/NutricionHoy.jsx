import { useEffect, useState } from 'react'
import { Utensils, ChevronRight } from 'lucide-react'
import { sumar } from '../../lib/calculos/comida.js'
import { hoyMadrid } from '../ligas/fechas.js'
import * as api from './api.js'

// Tarjeta "Comida de hoy" para el Resumen de Mi progreso
export default function NutricionHoy({ objetivoKcal, objetivoProteina, onAbrir }) {
  const [total, setTotal] = useState(null)
  useEffect(() => { const h = hoyMadrid(); api.comidasEntre(h, h).then((c) => setTotal(sumar(c))).catch(() => {}) }, [])
  if (!total) return null
  const pct = Math.min(100, (total.kcal / (objetivoKcal || 2000)) * 100)
  return (
    <button onClick={onAbrir} className="animar-entrada w-full rounded-2xl border border-borde bg-tarjeta p-5 text-left">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#e76624]/15 text-[#e76624]"><Utensils size={18} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs uppercase tracking-widest text-suave">Comida de hoy</span>
          <span className="block font-semibold">{total.kcal ? `${total.kcal} / ${objetivoKcal} kcal · ${Math.round(total.proteinas_g)} / ${objetivoProteina} g proteína` : 'Apunta lo que comes y suma puntos'}</span>
        </span>
        <ChevronRight size={18} className="text-suave" />
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-borde"><div className="h-full rounded-full bg-oro" style={{ width: `${pct}%` }} /></div>
    </button>
  )
}
