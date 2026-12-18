import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Trophy, ChevronRight } from 'lucide-react'
import { usePlan } from '../../lib/plan.jsx'
import { misRetos } from './api.js'
import { TarjetaReto } from './Retos.jsx'

// Acceso a los retos desde el Resumen: solo aparece si hay alguno abierto para mí
export default function RetosResumen() {
  const { ajustes, esAdmin, listo } = usePlan()
  const [lista, setLista] = useState([])
  const encendido = ajustes.retos_activos || esAdmin
  useEffect(() => { if (listo && encendido) misRetos().then(setLista).catch(() => setLista([])) }, [listo, encendido])

  const activos = lista.filter((x) => x.reto.estado === 'activo')
  if (!encendido || activos.length === 0) return null
  const primero = activos.find((x) => x.mia && !x.mia.completado_en) ?? activos[0]
  return (
    <section>
      <Link to="/retos" className="mb-2 flex items-center justify-between">
        <span className="eyebrow flex items-center gap-2"><Trophy size={13} className="text-oro" /> Retos patrocinados</span>
        <span className="flex items-center text-xs text-oro">{activos.length > 1 ? `Ver los ${activos.length}` : 'Ver'} <ChevronRight size={14} /></span>
      </Link>
      <TarjetaReto x={primero} />
    </section>
  )
}
