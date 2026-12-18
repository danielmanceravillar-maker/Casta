import { useEffect, useState } from 'react'
import { PlayCircle, Crown } from 'lucide-react'
import { usePlan } from '../../lib/plan.jsx'
import { TEMAS } from '../../config/monetizacion.js'
import Hoja from '../../components/Hoja.jsx'
import Boton from '../../components/Boton.jsx'

const SEGUNDOS = 15

// Anuncio recompensado OPCIONAL: ves un anuncio de 15 s y pruebas un tema Premium 24 horas.
// La recompensa es solo estética: nunca puntos ni nada de la competición.
// En la web es un anuncio propio; en la app nativa será un anuncio recompensado de AdMob.
export default function Recompensado() {
  const { prestarTema } = usePlan()
  const [fase, setFase] = useState(null) // null | 'viendo' | 'elegir'
  const [quedan, setQuedan] = useState(SEGUNDOS)

  useEffect(() => {
    if (fase !== 'viendo') return
    if (quedan <= 0) { setFase('elegir'); return }
    const t = setTimeout(() => setQuedan((q) => q - 1), 1000)
    return () => clearTimeout(t)
  }, [fase, quedan])

  return (
    <>
      <button onClick={() => { setQuedan(SEGUNDOS); setFase('viendo') }} className="flex w-full items-center gap-2 rounded-xl border border-dashed border-oro/40 bg-oro/[.04] px-3 py-2.5 text-left text-xs text-suave">
        <PlayCircle size={18} className="shrink-0 text-oro" /> <span>Mira un anuncio de {SEGUNDOS} s y <b className="text-texto">prueba un tema 24 h</b>. Opcional.</span>
      </button>
      {fase && (
        <Hoja titulo={fase === 'viendo' ? 'Anuncio' : 'Elige tu tema'} onCerrar={() => setFase(null)}>
          {fase === 'viendo' ? (
            <div className="space-y-4 pb-2 text-center">
              <div className="card-oro p-6">
                <Crown size={34} className="mx-auto text-oro" />
                <p className="mt-3 font-titulo text-xl font-bold">CASTA Premium</p>
                <p className="mt-1 text-sm text-suave">Estadísticas avanzadas, temas, insignias y ligas más grandes. Juego limpio siempre.</p>
              </div>
              <div className="barra"><span className="bg-oro" style={{ width: `${((SEGUNDOS - quedan) / SEGUNDOS) * 100}%` }} /></div>
              <p className="text-xs text-suave">Tu recompensa en {quedan} s · puedes cerrar cuando quieras (sin recompensa)</p>
            </div>
          ) : (
            <div className="space-y-2 pb-2">
              {TEMAS.filter((t) => t.clave !== 'oro').map((t) => (
                <Boton key={t.clave} variante="borde" onClick={() => { prestarTema(t.clave); setFase(null) }}>
                  <span className="h-4 w-4 rounded-full" style={{ background: t.color }} /> {t.nombre} durante 24 h
                </Boton>
              ))}
            </div>
          )}
        </Hoja>
      )}
    </>
  )
}
