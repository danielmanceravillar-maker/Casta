import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Crown, Users, X } from 'lucide-react'
import { usePlan } from '../../lib/plan.jsx'
import { ADSENSE } from '../../config/monetizacion.js'
import ConsentimientoAnuncios from './ConsentimientoAnuncios.jsx'

// Anuncio suave. SOLO se coloca en el resumen semanal; nunca al registrar entrenos ni comidas.
// - Sin consentimiento (o sin red configurada): anuncio propio de CASTA, sin cookies ni rastreo.
// - Con consentimiento y AdSense configurado: bloque de Google.
const PROPIOS = [
  { Icono: Crown, titulo: 'Sin anuncios con Premium', texto: 'Estadísticas avanzadas, temas e insignias. Sin ventajas en la competición.', a: '/premium', boton: 'Ver Premium' },
  { Icono: Users, titulo: 'Reta a tu grupo', texto: 'Crea una liga en 10 segundos y comparte el código por WhatsApp.', a: '/ligas', boton: 'Crear liga' },
]

export default function Anuncio() {
  const { verAnuncios, ajustes, perfil } = usePlan()
  const [cerrado, setCerrado] = useState(() => sessionStorage.getItem('casta.anuncioCerrado') === '1')
  const [propio] = useState(() => PROPIOS[Math.floor(Math.random() * PROPIOS.length)])
  if (!verAnuncios || cerrado) return null

  const red = ajustes.anuncios_red && ADSENSE.cliente && ADSENSE.bloque
  const pedirConsentimiento = red && !perfil?.anuncios_consentimiento
  const usarRed = red && perfil?.anuncios_consentimiento === 'aceptado'
  const cerrar = () => { sessionStorage.setItem('casta.anuncioCerrado', '1'); setCerrado(true) }

  return (
    <>
      {pedirConsentimiento && <ConsentimientoAnuncios />}
      <aside aria-label="Anuncio" className="card relative overflow-hidden p-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="pildora bg-white/5 px-2 py-0.5 text-[10px] uppercase tracking-wider text-tenue">Anuncio</span>
          <button onClick={cerrar} aria-label="Cerrar anuncio" className="grid h-7 w-7 place-items-center rounded-full text-tenue"><X size={14} /></button>
        </div>
        {usarRed ? <BloqueAdsense /> : (
          <div className="flex items-center gap-3">
            <span className="icono-chip h-11 w-11 shrink-0 text-oro"><propio.Icono size={20} /></span>
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{propio.titulo}</p><p className="text-xs text-suave">{propio.texto}</p></div>
            <Link to={propio.a} className="pildora shrink-0 bg-oro/15 px-3 py-1.5 text-oro">{propio.boton}</Link>
          </div>
        )}
      </aside>
    </>
  )
}

// Carga el script de Google solo cuando hay consentimiento
function BloqueAdsense() {
  const ref = useRef(null)
  useEffect(() => {
    if (!document.getElementById('adsense')) {
      const s = document.createElement('script')
      s.id = 'adsense'; s.async = true; s.crossOrigin = 'anonymous'
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE.cliente}`
      document.head.appendChild(s)
    }
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}) } catch { /* bloqueador de anuncios */ }
  }, [])
  return <ins ref={ref} className="adsbygoogle block min-h-[90px]" data-ad-client={ADSENSE.cliente} data-ad-slot={ADSENSE.bloque} data-ad-format="auto" data-full-width-responsive="true" />
}
