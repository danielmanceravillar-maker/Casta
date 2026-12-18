import { Suspense } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Settings } from 'lucide-react'
import BottomNav from '../components/BottomNav.jsx'
import BotonEntrenar from '../components/BotonEntrenar.jsx'
import Campana from '../features/notificaciones/Campana.jsx'
import Tutorial from '../features/bienvenida/Tutorial.jsx'

// Esqueleto mientras se descarga una pantalla (solo la primera vez)
function CargandoPantalla() {
  return (
    <div className="space-y-4 pt-2">
      <div className="esqueleto h-9 w-2/3" />
      <div className="esqueleto h-32" />
      <div className="esqueleto h-24" />
    </div>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <Link to="/progreso" className="font-titulo text-xl font-extrabold tracking-[0.3em] text-oro">CASTA</Link>
        <div className="-mr-2 flex items-center">
          <Campana />
          <Link to="/ajustes" data-tutorial="ajustes" aria-label="Ajustes"
            className={`grid h-10 w-10 place-items-center rounded-full ${pathname === '/ajustes' ? 'text-oro' : 'text-suave hover:text-texto'}`}>
            <Settings size={20} />
          </Link>
        </div>
      </header>
      <main className="flex-1 px-5 pb-44">
        <Suspense fallback={<CargandoPantalla />}>
          <Outlet />
        </Suspense>
      </main>
      <BotonEntrenar />
      <BottomNav />
      <Tutorial />
    </div>
  )
}
