import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './app/App.jsx'
import { AuthProvider } from './features/auth/AuthProvider.jsx'
import { PlanProvider } from './lib/plan.jsx'
import ErrorPantalla from './app/ErrorPantalla.jsx'
import './index.css'
import { instalarTeclado } from './lib/teclado.js'

// Que el teclado del móvil nunca tape el campo que estás rellenando
instalarTeclado()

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

// Aparecer al desplazarte: solo las tarjetas que nacen fuera de la pantalla
// Inclinación 3D al pulsar una tarjeta
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const SEL = '.card, .card-oro'
  const io = new IntersectionObserver((entradas) => {
    for (const e of entradas) if (e.isIntersecting) { e.target.classList.replace('rv-oculto', 'rv-visible'); io.unobserve(e.target) }
  }, { rootMargin: '0px 0px -8% 0px' })
  const preparar = (el) => {
    if (el.dataset.rv) return
    el.dataset.rv = '1'
    if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('rv-oculto'); io.observe(el) }
  }
  new MutationObserver((cambios) => {
    for (const c of cambios) for (const n of c.addedNodes) {
      if (n.nodeType !== 1) continue
      if (n.matches(SEL)) preparar(n)
      n.querySelectorAll?.(SEL).forEach(preparar)
    }
  }).observe(document.getElementById('root'), { childList: true, subtree: true })

  let pulsada = null
  const soltar = () => {
    if (!pulsada) return
    const t = pulsada; pulsada = null
    t.classList.replace('inclinada', 'soltada'); t.style.transform = ''
    setTimeout(() => t.classList.remove('soltada'), 500)
  }
  document.addEventListener('pointerdown', (e) => {
    const t = e.target.closest?.(SEL)
    if (!t || t.offsetHeight > 420) return // las tarjetas muy altas no se inclinan
    const r = t.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5
    pulsada = t; t.classList.remove('soltada'); t.classList.add('inclinada')
    t.style.transform = `perspective(700px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) scale(.985)`
  }, { passive: true })
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'scroll']) document.addEventListener(ev, soltar, { passive: true, capture: ev === 'scroll' })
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
