import { useMemo, useState } from 'react'
import { Search, Plus, Pencil } from 'lucide-react'
import Hoja from '../../components/Hoja.jsx'
import FormEjercicio from './FormEjercicio.jsx'
import { GRUPOS } from './api.js'

// Biblioteca de ejercicios: buscar, filtrar por grupo, recientes primero, crear y editar
export default function SelectorEjercicio({ ejercicios, recientes, userId, admin, onElegir, onCerrar, onCambioLista }) {
  const [texto, setTexto] = useState('')
  const [grupo, setGrupo] = useState(null)
  const [editando, setEditando] = useState(null) // null | 'nuevo' | ejercicio

  const filtrados = useMemo(() => {
    const t = normalizar(texto)
    return ejercicios.filter((e) => (!grupo || e.grupo_muscular === grupo) && (!t || normalizar(e.nombre).includes(t)))
  }, [ejercicios, texto, grupo])

  const recientesEj = !texto && !grupo ? recientes.map((id) => ejercicios.find((e) => e.id === id)).filter(Boolean) : []

  if (editando) {
    return (
      <Hoja titulo={editando === 'nuevo' ? 'Nuevo ejercicio' : 'Editar ejercicio'} onCerrar={() => setEditando(null)}>
        <FormEjercicio ejercicio={editando === 'nuevo' ? null : editando} userId={userId} admin={admin} nombreInicial={texto}
          onGuardado={(ej) => { onCambioLista('guardado', ej); setEditando(null); if (editando === 'nuevo') onElegir(ej) }}
          onBorrado={(id) => { onCambioLista('borrado', { id }); setEditando(null) }} />
      </Hoja>
    )
  }

  const Fila = ({ e }) => {
    const editable = admin || e.creado_por === userId
    return (
      <li className="flex items-center gap-2">
        <button onClick={() => onElegir(e)} className="flex flex-1 items-center gap-3 rounded-xl px-2 py-2.5 text-left transition active:bg-white/5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[.04] font-titulo text-sm font-bold text-oro/90">{e.nombre[0]}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-medium">{e.nombre}</span>
            <span className="text-xs capitalize text-suave">{e.grupo_muscular}{e.creado_por ? ' · Personal' : ''}</span>
          </span>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-oro/12 text-oro"><Plus size={17} /></span>
        </button>
        {editable && (
          <button onClick={() => setEditando(e)} aria-label="Editar" className="grid h-9 w-9 place-items-center rounded-full text-suave"><Pencil size={15} /></button>
        )}
      </li>
    )
  }

  return (
    <Hoja titulo="Añadir ejercicio" onCerrar={onCerrar}>
      <div className="sticky top-0 z-10 space-y-3 bg-tarjeta pb-3">
        <label className="flex h-12 items-center gap-2 rounded-xl border border-borde bg-capa px-3.5 transition focus-within:border-oro focus-within:ring-4 focus-within:ring-oro/10">
          <Search size={16} className="text-suave" />
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar ejercicio"
            className="w-full bg-transparent py-3 text-sm outline-none" />
        </label>
        <div className="sin-barra -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          {[null, ...GRUPOS].map((g) => (
            <button key={g ?? 'todos'} onClick={() => setGrupo(g)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition ${grupo === g ? 'border-transparent bg-oro text-fondo' : 'border-borde bg-capa text-suave'}`}>
              {g ?? 'Todos'}
            </button>
          ))}
        </div>
      </div>

      {recientesEj.length > 0 && (
        <>
          <p className="mb-1 mt-1 eyebrow">Recientes</p>
          <ul className="mb-3 divide-y divide-white/5">{recientesEj.map((e) => <Fila key={e.id} e={e} />)}</ul>
          <p className="mb-1 eyebrow">Todos</p>
        </>
      )}
      <ul className="divide-y divide-white/5">{filtrados.map((e) => <Fila key={e.id} e={e} />)}</ul>
      {filtrados.length === 0 && <p className="py-6 text-center text-sm text-suave">No hay resultados.</p>}

      <button onClick={() => setEditando('nuevo')}
        className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-oro/50 bg-oro/[.04] text-sm font-semibold text-oro">
        <Plus size={16} /> Crear ejercicio{texto ? ` "${texto}"` : ''}
      </button>
    </Hoja>
  )
}

const normalizar = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()
