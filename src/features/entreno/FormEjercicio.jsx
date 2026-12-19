import { useState } from 'react'
import Campo from '../../components/Campo.jsx'
import Opciones from '../../components/Opciones.jsx'
import Boton from '../../components/Boton.jsx'
import { GRUPOS, TIPOS, guardarEjercicio, borrarEjercicio } from './api.js'

// Crear o editar un ejercicio. Los propios no cuentan para la competición.
// El administrador puede crear ejercicios oficiales (para todos) y editar cualquiera.
export default function FormEjercicio({ ejercicio, userId, admin, nombreInicial = '', onGuardado, onBorrado }) {
  const [nombre, setNombre] = useState(ejercicio?.nombre ?? nombreInicial)
  const [grupo, setGrupo] = useState(ejercicio?.grupo_muscular ?? 'pecho')
  const [tipo, setTipo] = useState(ejercicio?.tipo ?? 'barra')
  const [oficial, setOficial] = useState(ejercicio ? ejercicio.creado_por === null : false)
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function guardar(e) {
    e.preventDefault()
    if (nombre.trim().length < 3) return setError('Pon un nombre de al menos 3 letras.')
    setEnviando(true)
    try {
      const datos = { nombre: nombre.trim(), grupo_muscular: grupo, tipo, usa_peso_corporal: tipo === 'peso_corporal' }
      if (!ejercicio) datos.creado_por = admin && oficial ? null : userId
      onGuardado(await guardarEjercicio(datos, ejercicio?.id))
    } catch (err) {
      setError(err.message.includes('duplicate') ? 'Ya existe un ejercicio con ese nombre.' : err.message)
    }
    setEnviando(false)
  }

  async function borrar() {
    if (!window.confirm(`¿Borrar "${ejercicio.nombre}"? Tus series anteriores se conservan.`)) return
    try { await borrarEjercicio(ejercicio.id); onBorrado(ejercicio.id) } catch (err) { setError(err.message) }
  }

  return (
    <form onSubmit={guardar} className="space-y-5 pb-2">
      <Campo etiqueta="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="ej. Press Arnold" autoFocus />
      <Opciones etiqueta="Grupo muscular" valor={grupo} onCambio={setGrupo} columnas={4}
        opciones={GRUPOS.map((g) => ({ valor: g, texto: g[0].toUpperCase() + g.slice(1) }))} />
      <Opciones etiqueta="Tipo" valor={tipo} onCambio={setTipo} columnas={3} opciones={TIPOS} />
      {tipo === 'peso_corporal' && <p className="-mt-3 text-xs text-suave">Se contará tu peso corporal + el lastre que añadas.</p>}
      {admin && !ejercicio && (
        <label className="flex items-center gap-3 rounded-xl border border-oro/40 p-3 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[var(--color-oro)]" checked={oficial} onChange={(e) => setOficial(e.target.checked)} />
          <span>Oficial: lo verán todos y cuenta para la competición</span>
        </label>
      )}
      {!admin && !ejercicio && <p className="text-xs text-suave">Los ejercicios que crees solo los ves tú y cuentan para tu progreso, no para las ligas.</p>}
      {error && <p className="text-sm text-baja">{error}</p>}
      <Boton type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar ejercicio'}</Boton>
      {ejercicio && <Boton type="button" variante="borde" className="text-baja" onClick={borrar}>Borrar ejercicio</Boton>}
    </form>
  )
}
