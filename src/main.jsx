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
