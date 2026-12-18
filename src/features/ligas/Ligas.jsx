import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronRight, Plus, KeyRound, Users } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import TituloSeccion from '../../components/TituloSeccion.jsx'
import Cargando from '../../components/Cargando.jsx'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import Hoja from '../../components/Hoja.jsx'
import * as api from './api.js'

export { PENDIENTE } from './pendiente.js'
import { PENDIENTE } from './pendiente.js'

// Lista de mis ligas, crear una nueva o unirse con código
export default function Ligas() {
  const { usuario } = useAuth()
  const navegar = useNavigate()
  const [ligas, setLigas] = useState(null)
  const [hoja, setHoja] = useState(null) // 'crear' | 'unirse'
  const [valor, setValor] = useState('')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    (async () => {
      // Si vino con un enlace de invitación, se une automáticamente
      const codigo = localStorage.getItem(PENDIENTE)
      if (codigo) {
        localStorage.removeItem(PENDIENTE)
        try { const id = await api.unirse(codigo); return navegar(`/ligas/${id}`, { replace: true }) } catch (e) { setError(e.message) }
      }
      api.misLigas(usuario.id).then(setLigas).catch((e) => setError(e.message))
    })()
  }, [usuario.id, navegar])

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true); setError(null)
    try {
      if (hoja === 'crear') {
        if (valor.trim().length < 3) throw new Error('El nombre debe tener al menos 3 letras.')
        const liga = await api.crearLiga(valor, usuario.id)
        navegar(`/ligas/${liga.id}?nueva=1`)
      } else {
        const id = await api.unirse(valor)
        navegar(`/ligas/${id}`)
      }
    } catch (err) { setError(err.message) }
    setEnviando(false)
  }

  if (!ligas && !error) return <Cargando />
  return (
    <>
      <TituloSeccion titulo="Ligas" subtitulo="Aquí cualquiera puede ganar a sus amigos." />
      {error && !hoja && <p className="mb-3 rounded-xl border border-baja/40 p-3 text-sm text-baja">{error}</p>}

      {ligas?.length === 0 && (
        <div className="mb-5 rounded-2xl border border-ligas/30 bg-gradient-to-b from-ligas/10 to-tarjeta p-6 text-center animar-entrada">
          <Users size={34} className="mx-auto text-ligas" />
          <p className="mt-3 font-titulo text-lg font-semibold">Reta a tus amigos</p>
          <p className="mt-1 text-sm text-suave">De 2 a 12 personas, temporadas de 4 semanas. No gana el que más levanta: gana el que más mejora y el más constante.</p>
        </div>
      )}

      <ul className="space-y-2">
        {ligas?.map((l) => (
          <li key={l.id}>
            <Link to={`/ligas/${l.id}`} className="flex items-center gap-3 rounded-2xl border border-borde bg-tarjeta p-4 active:border-ligas/60 animar-entrada">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-ligas/15 font-titulo text-lg font-bold text-ligas">{l.nombre[0].toUpperCase()}</span>
              <div className="flex-1"><p className="font-semibold">{l.nombre}</p><p className="text-xs text-suave">{l.rol === 'creador' ? 'Creada por ti' : 'Miembro'} · código {l.codigo}</p></div>
              <ChevronRight size={18} className="text-suave" />
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <Boton onClick={() => { setHoja('crear'); setValor(''); setError(null) }}><Plus size={18} /> Crear liga</Boton>
        <Boton variante="borde" onClick={() => { setHoja('unirse'); setValor(''); setError(null) }}><KeyRound size={16} /> Tengo código</Boton>
      </div>

      {hoja && (
        <Hoja titulo={hoja === 'crear' ? 'Nueva liga' : 'Unirme a una liga'} onCerrar={() => setHoja(null)}>
          <form onSubmit={enviar} className="space-y-4 pb-2">
            <Campo etiqueta={hoja === 'crear' ? 'Nombre de la liga' : 'Código de 6 caracteres'} value={valor} autoFocus maxLength={hoja === 'crear' ? 40 : 6}
              onChange={(e) => setValor(hoja === 'crear' ? e.target.value : e.target.value.toUpperCase())}
              placeholder={hoja === 'crear' ? 'Los del gym' : 'A1B2C3'} />
            {error && <p className="text-sm text-baja">{error}</p>}
            <Boton type="submit" disabled={enviando}>{enviando ? 'Un momento…' : hoja === 'crear' ? 'Crear liga' : 'Unirme'}</Boton>
          </form>
        </Hoja>
      )}
    </>
  )
}
