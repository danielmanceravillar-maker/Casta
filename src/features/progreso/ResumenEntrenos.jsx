import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Trophy, History } from 'lucide-react'
import { ultimosRecords } from '../entreno/api.js'

// Acceso al historial y últimos récords personales
export default function ResumenEntrenos() {
  const [records, setRecords] = useState([])
  useEffect(() => { ultimosRecords().then(setRecords).catch(() => {}) }, [])
  return (
    <>
      {records.length > 0 && (
        <section className="card p-5">
          <p className="eyebrow mb-3 flex items-center gap-2"><Trophy size={14} className="text-oro" /> Últimos récords</p>
          <ul className="divide-y divide-borde">
            {records.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2.5 text-sm first:pt-0 last:pb-0">
                <span className="text-texto/90">{r.ejercicios?.nombre}</span>
                <b className="font-titulo text-[15px] texto-oro">{Number(r.rm_estimado).toFixed(1).replace('.', ',')} kg</b>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Link to="/entrenos" className="card flex items-center gap-3 p-4">
        <span className="icono-chip h-10 w-10 text-oro"><History size={19} /></span>
        <span className="flex-1">
          <span className="block text-[15px] font-semibold">Historial de entrenos</span>
          <span className="block text-xs text-suave">Todas tus sesiones, series y récords</span>
        </span>
        <ChevronRight size={18} className="text-suave" />
      </Link>
    </>
  )
}
