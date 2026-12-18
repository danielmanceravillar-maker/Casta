import { useEffect, useState } from 'react'
import { esIOS, estaInstalada } from './push.js'

// Chrome y Android avisan de que la app se puede instalar con el evento "beforeinstallprompt".
// Se guarda en cuanto llega (aunque aún no se esté viendo la pantalla de Ajustes).
let aviso = null
const oyentes = new Set()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    aviso = e
    oyentes.forEach((f) => f())
  })
  window.addEventListener('appinstalled', () => {
    aviso = null
    oyentes.forEach((f) => f())
  })
}

export function useInstalar() {
  const [, refrescar] = useState(0)
  useEffect(() => {
    const f = () => refrescar((n) => n + 1)
    oyentes.add(f)
    return () => oyentes.delete(f)
  }, [])

  return {
    instalada: estaInstalada(),
    ios: esIOS(),
    puedeDirecto: Boolean(aviso), // Android / Chrome / Edge: botón que instala directamente
    async instalar() {
      if (!aviso) return false
      aviso.prompt()
      const { outcome } = await aviso.userChoice
      aviso = null
      oyentes.forEach((f) => f())
      return outcome === 'accepted'
    },
  }
}
