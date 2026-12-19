import { useEffect, useRef, useState } from 'react'
import { Share2, Download } from 'lucide-react'
import Hoja from '../../components/Hoja.jsx'
import Boton from '../../components/Boton.jsx'
import { useAuth } from '../auth/AuthProvider.jsx'
import { cargarResumen } from './api.js'
import { cargarFuentes, dibujarTarjeta, compartirTarjeta } from './dibujar.js'

// Hoja con la vista previa de la tarjeta semanal y el botón Compartir
export default function TarjetaSemanal({ onCerrar }) {
  const { usuario } = useAuth()
  const lienzo = useRef(null)
  const [resumen, setResumen] = useState(null)
  const [vista, setVista] = useState(null)
  const [estado, setEstado] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let vivo = true
    Promise.all([cargarResumen(usuario.id), cargarFuentes()]).then(([r]) => {
      if (!vivo) return
      const c = document.createElement('canvas')
      dibujarTarjeta(c, r)
      lienzo.current = c
      setResumen(r); setVista(c.toDataURL('image/jpeg', 0.85))
    }).catch((e) => vivo && setError(e.message))
    return () => { vivo = false }
  }, [usuario.id])

  const puedeCompartir = typeof navigator !== 'undefined' && Boolean(navigator.canShare)
  async function compartir() {
    setEstado('…')
    setEstado(await compartirTarjeta(lienzo.current, resumen))
  }

  return (
    <Hoja titulo="Tu semana en CASTA" onCerrar={onCerrar}>
      <div className="space-y-3 pb-2">
        {error ? <p className="text-sm text-baja">{error}</p> : !vista ? (
          <div className="esqueleto mx-auto aspect-[9/16] w-3/5 rounded-2xl" />
        ) : (
          <img src={vista} alt="Tarjeta con tu semana: puesto, puntos, récords y racha" className="mx-auto aspect-[9/16] w-3/5 rounded-2xl border border-borde shadow-[0_20px_60px_-20px_rgba(0,0,0,.9)]" />
        )}
        <p className="text-center text-[11px] text-suave">Solo sale tu alias. Nunca tu nombre ni tu peso.</p>
        <Boton onClick={compartir} disabled={!vista || estado === '…'}>
          {puedeCompartir ? <><Share2 size={17} /> Compartir</> : <><Download size={17} /> Descargar imagen</>}
        </Boton>
        {estado === 'descargada' && <p className="text-center text-xs text-progreso">Imagen guardada. Súbela a tu historia.</p>}
        {estado === 'compartida' && <p className="text-center text-xs text-progreso">¡Compartida!</p>}
      </div>
    </Hoja>
  )
}
