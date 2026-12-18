import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Trophy, History } from 'lucide-react'
import { ultimosRecords } from '../entreno/api.js'
import Tarjeta from '../../components/Tarjeta.jsx'

// Acceso al historial y últimos récords personales
export default function ResumenEntrenos() {
  const [records, setRecords] = useState([])
  useEffect(() => { ultimosRecords().then(setRecords).catch(() => {}) }, [])
  return (
    <>
      <Link to="/entrenos" className="mt-4 flex items-center gap-3 rounded-2xl border border-borde bg-tarjeta p-4 active:border-oro/50">
        <History size={20} className="text-oro" />
        <span className="flex-1 text-sm font-medium">Historial de entrenos</span>
        <ChevronRight size={18} className="text-suave" />
      </Link>
      {records.length > 0 && (
        <Tarjeta className="mt-4">
          <p className="mb-3 flex items-center gap-2 text-xs uppercase tracking-widest text-suave"><Trophy size={14} className="text-oro" /> Últimos récords</p>
          <ul className="space-y-1.5 text-sm">
            {records.map((r) => (
              <li key={r.id} className="flex justify-between">
                <span>{r.ejercicios?.nombre}</span>
                <b className="font-titulo text-oro">{Number(r.rm_estimado).toFixed(1)} kg</b>
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}
    </>
  )
}
