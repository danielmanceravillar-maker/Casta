import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useSearchParams } from 'react-router-dom'
import { Dumbbell, TrendingUp, Trophy, Building2, Bell } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import { miPerfil, marcarTutorialVisto } from '../ajustes/api.js'

// Tutorial corto (5 pasos) que aparece la primera vez que se entra en la app
const PASOS = [
  { Icono: Dumbbell, color: 'text-oro', titulo: 'Apunta cada entreno', texto: 'Toca el botón dorado del centro, elige ejercicios y apunta peso y repeticiones. Los récords se detectan solos.', zona: 'entrenar' },
  { Icono: TrendingUp, color: 'text-progreso', titulo: 'Mi progreso', texto: 'Aquí ves tu fuerza, tu cuerpo, tu nutrición y tus logros. Tu rival eres tú hace un mes.', zona: 'progreso' },
  { Icono: Trophy, color: 'text-ligas', titulo: 'Ligas', texto: 'Crea una liga e invita a tus amigos con un enlace. Cada lunes empieza una semana nueva de 1000 puntos.', zona: 'ligas' },
  { Icono: Building2, color: 'text-oro', titulo: 'Gimnasios', texto: 'Únete a tu gimnasio con su código o QR y ayúdale a subir en la clasificación de tu provincia.', zona: 'gimnasios' },
  { Icono: Bell, color: 'text-texto', titulo: 'Que no se te pase', texto: 'En Perfil (abajo a la derecha) puedes activar avisos para entrenar, apuntar comidas y el cierre de semana.', zona: 'ajustes' },
]

// Mide dónde está en pantalla el elemento marcado con data-tutorial="…" (para el foco luminoso)
function useRect(zona) {
  const [r, setR] = useState(null)
  useEffect(() => {
    const medir = () => {
      const el = document.querySelector(`[data-tutorial="${zona}"]`)
      setR(el ? el.getBoundingClientRect() : null)
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [zona])
  return r
}

export default function Tutorial() {
  const { usuario } = useAuth()
  const [params, setParams] = useSearchParams()
  const [visible, setVisible] = useState(false)
  const [i, setI] = useState(0)

  useEffect(() => {
    if (params.get('tutorial') === '1') { setVisible(true); setI(0); return }
    if (localStorage.getItem('casta.tutorial') === 'visto') return
    miPerfil(usuario.id).then((p) => {
      if (p.tutorial_visto_en) localStorage.setItem('casta.tutorial', 'visto')
      else setVisible(true)
    }).catch(() => {})
  }, [usuario.id, params])

  const p = PASOS[i]
  const rect = useRect(visible ? p.zona : null)
  if (!visible) return null

  function cerrar() {
    setVisible(false)
    localStorage.setItem('casta.tutorial', 'visto')
    marcarTutorialVisto(usuario.id)
    if (params.get('tutorial')) { params.delete('tutorial'); setParams(params, { replace: true }) }
  }

  const ultimo = i === PASOS.length - 1
  return createPortal(
    <div className="fixed inset-0 z-50 fundido" role="dialog" aria-modal="true" aria-label="Tutorial">
      <div className={`absolute inset-0 ${rect ? '' : 'bg-black/80'}`} onClick={cerrar} />
      {rect && (
        <div className="pointer-events-none absolute rounded-2xl ring-2 ring-oro shadow-[0_0_0_9999px_rgba(0,0,0,.8),0_0_30px_rgba(var(--oro-rgb),.55)] transition-all duration-500"
          style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 }} />
      )}
      <div className="absolute inset-x-0 top-1/2 mx-auto w-[calc(100%-2.5rem)] max-w-sm -translate-y-1/2">
        <div key={i} className="celebracion rounded-3xl border border-borde bg-tarjeta p-6">
          <div className="flex items-center justify-between">
            <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-fondo ${p.color}`}><p.Icono size={24} /></span>
            <span className="text-xs text-suave">{i + 1} de {PASOS.length}</span>
          </div>
          <h2 className="mt-4 font-titulo text-xl font-semibold">{p.titulo}</h2>
          <p className="mt-2 text-sm leading-relaxed text-suave">{p.texto}</p>
          <div className="mt-6 flex gap-2">
            {!ultimo && <button onClick={cerrar} className="flex-1 rounded-xl py-3 text-sm text-suave">Saltar</button>}
            <button onClick={() => (ultimo ? cerrar() : setI(i + 1))} className="flex-1 rounded-xl bg-oro py-3 text-sm font-semibold text-fondo">
              {ultimo ? '¡A entrenar!' : 'Siguiente'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
