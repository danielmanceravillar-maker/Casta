import { useEffect, useState } from 'react'
import { Utensils, ChevronRight } from 'lucide-react'
import { sumar } from '../../lib/calculos/comida.js'
import { hoyMadrid } from '../ligas/fechas.js'
import Anillo from '../../components/graficas/Anillo.jsx'
import * as api from './api.js'

// Tarjeta "Comida de hoy" para el Resumen de Mi progreso
export default function NutricionHoy({ objetivoKcal, objetivoProteina, onAbrir }) {
  const [total, setTotal] = useState(null)
  useEffect(() => { const h = hoyMadrid(); api.comidasEntre(h, h).then((c) => setTotal(sumar(c))).catch(() => {}) }, [])
  if (!total) return null
  const pct = Math.min(1, total.kcal / (objetivoKcal || 2000))
  const pctP = Math.min(1, total.proteinas_g / (objetivoProteina || 100))
  return (
    <button onClick={onAbrir} className="card animar-entrada flex w-full items-center gap-4 p-4 text-left">
      <Anillo progreso={pct} tam={54} grosor={5} color="#E8833A">
        <Utensils size={18} className="text-[#E8833A]" />
      </Anillo>
      <span className="min-w-0 flex-1">
        <span className="eyebrow block">Nutrición de hoy</span>
        {total.kcal ? (
          <span className="mt-1 block">
            <b className="font-titulo text-lg">{total.kcal.toLocaleString('es-ES')}</b><span className="text-xs text-suave"> / {objetivoKcal} kcal</span>
            <span className="mx-2 text-tenue">·</span>
            <b className="font-titulo text-lg">{Math.round(total.proteinas_g)}</b><span className="text-xs text-suave"> / {objetivoProteina} g prot.</span>
            <span className="barra mt-2 !h-1"><span className="bg-progreso" style={{ width: `${pctP * 100}%` }} /></span>
          </span>
        ) : <span className="mt-1 block text-[15px] font-semibold">Apunta lo que comes y suma puntos</span>}
      </span>
      <ChevronRight size={18} className="text-suave" />
    </button>
  )
}
