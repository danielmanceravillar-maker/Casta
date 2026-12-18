import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { usePlan } from '../../lib/plan.jsx'
import Hoja from '../../components/Hoja.jsx'
import Boton from '../../components/Boton.jsx'

export async function guardarConsentimiento(userId, valor) {
  const cambios = { anuncios_consentimiento: valor, anuncios_consentimiento_en: new Date().toISOString() }
  const { error } = await supabase.from('perfiles').update(cambios).eq('id', userId)
  if (error) throw error
  return cambios
}

// Consentimiento RGPD para anuncios de terceros. Rechazar es igual de fácil que aceptar,
// y rechazar NO quita nada: solo se ven anuncios propios de CASTA, sin cookies.
export default function ConsentimientoAnuncios({ onCerrar }) {
  const { usuario } = useAuth()
  const { cambiarPerfil } = usePlan()
  const [abierta, setAbierta] = useState(true)
  if (!abierta) return null
  async function elegir(valor) {
    try { cambiarPerfil(await guardarConsentimiento(usuario.id, valor)) } catch { /* se volverá a preguntar */ }
    setAbierta(false); onCerrar?.()
  }
  return (
    <Hoja titulo="Anuncios y privacidad" onCerrar={() => { setAbierta(false); onCerrar?.() }}>
      <div className="space-y-3 pb-2">
        <span className="icono-chip h-11 w-11 text-oro"><ShieldCheck size={20} /></span>
        <p className="text-sm leading-relaxed text-suave">CASTA es gratis gracias a unos pocos anuncios, solo en el resumen semanal (nunca mientras entrenas o apuntas comidas).</p>
        <p className="text-sm leading-relaxed text-suave">¿Nos dejas mostrar anuncios de <b className="text-texto">Google</b>? Usan cookies e identificadores para elegir el anuncio y medirlo. Si dices que no, verás solo anuncios propios de CASTA, sin cookies. <b className="text-texto">Nunca compartimos tus datos de salud</b> (peso, medidas, comidas) con nadie.</p>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Boton variante="borde" onClick={() => elegir('rechazado')}>No, gracias</Boton>
          <Boton onClick={() => elegir('aceptado')}>Aceptar</Boton>
        </div>
        <p className="text-center text-[11px] text-tenue">Puedes cambiarlo cuando quieras en Perfil. Más info en la <Link to="/cookies" className="underline">política de cookies</Link>.</p>
      </div>
    </Hoja>
  )
}
