import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { useAuth } from '../features/auth/AuthProvider.jsx'
import { AJUSTES_POR_DEFECTO } from '../config/monetizacion.js'
import { esNativa } from './nativo.js'

// Plan del usuario (gratis o Premium) + interruptores de monetización, para toda la app.
// IMPORTANTE: nada de esto se usa para calcular puntos. Premium nunca da ventaja competitiva.
const PlanContext = createContext(null)
const ESTADOS_PREMIUM = ['trialing', 'active', 'past_due']
const TEMA_PRESTADO = 'casta.temaPrestado' // tema probado con un anuncio recompensado: { tema, hasta }

export function premiumVigente(s, ahora = Date.now()) {
  if (!s || !ESTADOS_PREMIUM.includes(s.estado)) return false
  return !s.fin_periodo || new Date(s.fin_periodo).getTime() > ahora - 3 * 864e5
}

export function PlanProvider({ children }) {
  const { usuario } = useAuth()
  const [ajustes, setAjustes] = useState(AJUSTES_POR_DEFECTO)
  const [premiumGlobal, setPremiumGlobal] = useState(false) // interruptor real, también dentro de la app nativa
  const [susc, setSusc] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [esAdmin, setEsAdmin] = useState(false)
  const [listo, setListo] = useState(false)
  const [prestado, setPrestado] = useState(() => { try { return JSON.parse(localStorage.getItem(TEMA_PRESTADO)) } catch { return null } })

  const recargar = useCallback(async () => {
    if (!usuario) return
    const [a, s, p, ad] = await Promise.all([
      supabase.from('ajustes_app').select('*').maybeSingle(),
      supabase.from('suscripciones').select('*').eq('user_id', usuario.id).maybeSingle(),
      supabase.from('perfiles').select('tema, insignia, anuncios_consentimiento').eq('id', usuario.id).maybeSingle(),
      supabase.from('administradores').select('user_id').eq('user_id', usuario.id).maybeSingle(),
    ])
    const leidos = { ...AJUSTES_POR_DEFECTO, ...(a.data ?? {}) } // si la tabla aún no existe, todo apagado
    // Dentro de la app de iPhone/Android no se cobra con Stripe (normas de las tiendas): pagos ocultos.
    // Quien ya pagó en la web conserva su Premium. Fase 11: RevenueCat lo activará más adelante.
    setPremiumGlobal(Boolean(leidos.premium_activo))
    setAjustes(esNativa() ? { ...leidos, pagos_activos: false, premium_activo: false, gimnasios_pro_activo: false } : leidos)
    setSusc(s.data ?? null)
    setPerfil(p.data ?? null)
    setEsAdmin(Boolean(ad.data))
    setListo(true)
  }, [usuario])

  useEffect(() => { recargar() }, [recargar])

  const premium = premiumVigente(susc)
  // El administrador ve todo para poder probarlo antes de activarlo para el resto
  const verPremium = ajustes.premium_activo || esAdmin
  const puede = (_funcion) => (premiumGlobal || esAdmin) && (premium || esAdmin)
  const prestadoVigente = prestado && new Date(prestado.hasta).getTime() > Date.now() ? prestado : null
  const tema = (puede('temas') && perfil?.tema) || prestadoVigente?.tema || 'oro'

  // Aplica el tema a toda la app
  useEffect(() => { document.documentElement.dataset.tema = tema }, [tema])

  const valor = {
    listo, ajustes, susc, premium, esAdmin, perfil, tema, recargar,
    verPremium,                       // ¿se enseña Premium (precios, candados)?
    puede,                            // ¿puede usar un extra Premium?
    limiteHistorialDias: ajustes.premium_activo && !premium && !esAdmin ? ajustes.historial_gratis_dias : null,
    verAnuncios: ajustes.anuncios_activos && !premium,
    temaPrestado: prestadoVigente,
    prestarTema: (t, horas = 24) => {
      const v = { tema: t, hasta: new Date(Date.now() + horas * 36e5).toISOString() }
      localStorage.setItem(TEMA_PRESTADO, JSON.stringify(v)); setPrestado(v)
    },
    cambiarPerfil: (c) => setPerfil((p) => ({ ...p, ...c })),
  }
  return <PlanContext.Provider value={valor}>{children}</PlanContext.Provider>
}

export const usePlan = () => useContext(PlanContext) ?? {
  listo: false, ajustes: AJUSTES_POR_DEFECTO, premium: false, esAdmin: false, verPremium: false, puede: () => false,
  limiteHistorialDias: null, verAnuncios: false, tema: 'oro', recargar: () => {}, prestarTema: () => {}, cambiarPerfil: () => {},
}
