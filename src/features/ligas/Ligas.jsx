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
      <TituloSeccion antetitulo="Compite con los tuyos" titulo="Ligas" subtitulo="Aquí cualquiera puede ganar a sus amigos." />
      {error && !hoja && <p className="mb-3 rounded-2xl border border-baja/40 bg-baja/5 p-3 text-sm text-baja">{error}</p>}

      {ligas?.length === 0 && (
        <div className="card relative mb-5 overflow-hidden p-6 text-center animar-entrada">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-16 mx-auto h-40 w-40 rounded-full bg-ligas/25 blur-3xl" />
          <span className="icono-chip relative mx-auto h-14 w-14 text-ligas"><Users size={26} /></span>
          <p className="relative mt-4 font-titulo text-xl font-bold">Reta a tus amigos</p>
          <p className="relative mt-1.5 text-sm leading-relaxed text-suave">De 2 a 12 personas, temporadas de 4 semanas. No gana el que más levanta: gana el que más mejora y el más constante.</p>
        </div>
      )}

      {ligas?.length > 0 && <p className="eyebrow mb-2.5">Mis ligas · {ligas.length}</p>}
      <ul className="escalonar space-y-2.5">
        {ligas?.map((l) => (
          <li key={l.id}>
            <Link to={`/ligas/${l.id}`} className="card flex items-center gap-3.5 p-4 transition active:scale-[.99] active:border-ligas/60">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-ligas/35 to-ligas/5 font-titulo text-xl font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.15)]">{l.nombre[0].toUpperCase()}</span>
              <div className="min-w-0 flex-1"><p className="truncate font-titulo text-[17px] font-semibold">{l.nombre}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-suave">{l.rol === 'creador' && <span className="pildora bg-oro/12 py-0.5 text-oro">Creador</span>}<span className="font-mono tracking-wider">{l.codigo}</span></p></div>
              <span className="icono-chip h-8 w-8 text-suave"><ChevronRight size={16} /></span>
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
