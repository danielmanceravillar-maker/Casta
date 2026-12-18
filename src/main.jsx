import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './app/App.jsx'
import { AuthProvider } from './features/auth/AuthProvider.jsx'
import { PlanProvider } from './lib/plan.jsx'
import ErrorPantalla from './app/ErrorPantalla.jsx'
import './index.css'

// Bloquea el zoom con dos dedos en iPhone (Safari ignora user-scalable=no)
const bloquear = (e) => e.preventDefault()
document.addEventListener('gesturestart', bloquear, { passive: false })
document.addEventListener('gesturechange', bloquear, { passive: false })
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault() }, { passive: false })

// Reflejo de luz en las tarjetas: sigue al dedo o al ratón (una sola escucha para toda la app, sin coste)
let tarjetaIluminada = null
const iluminar = (e) => {
  const t = e.target.closest?.('.card, .card-oro, .bg-tarjeta')
  if (tarjetaIluminada && tarjetaIluminada !== t) { tarjetaIluminada.style.removeProperty('--lx'); tarjetaIluminada.style.removeProperty('--ly') }
  tarjetaIluminada = t
  if (!t) return
  const r = t.getBoundingClientRect()
  t.style.setProperty('--lx', `${e.clientX - r.left}px`)
  t.style.setProperty('--ly', `${e.clientY - r.top}px`)
}
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.addEventListener('pointermove', iluminar, { passive: true })
  document.addEventListener('pointerdown', iluminar, { passive: true })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorPantalla>
      <BrowserRouter>
        <AuthProvider>
          <PlanProvider>
            <App />
          </PlanProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorPantalla>
  </StrictMode>,
)
