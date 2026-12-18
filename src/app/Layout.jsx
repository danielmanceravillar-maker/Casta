import { Suspense } from 'react'
import { Link, Outlet } from 'react-router-dom'
import BottomNav from '../components/BottomNav.jsx'
import Marca from '../components/Marca.jsx'
import Campana from '../features/notificaciones/Campana.jsx'
import Tutorial from '../features/bienvenida/Tutorial.jsx'

// Esqueleto mientras se descarga una pantalla (solo la primera vez)
function CargandoPantalla() {
  return (
    <div className="space-y-4 pt-2">
      <div className="esqueleto h-10 w-2/3" />
      <div className="esqueleto h-40" />
      <div className="esqueleto h-24" />
    </div>
  )
}

export default function Layout() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between bg-gradient-to-b from-fondo via-fondo/90 to-transparent px-5 pb-3 pt-[max(0.9rem,env(safe-area-inset-top))]">
        <Link to="/progreso" className="flex items-center gap-2.5" aria-label="CASTA, inicio">
          <Marca tam={30} />
          <span className="font-titulo text-[15px] font-extrabold tracking-[0.34em] texto-oro">CASTA</span>
        </Link>
        <Campana />
      </header>
      <main className="flex-1 px-5 pb-36 pt-1">
        <Suspense fallback={<CargandoPantalla />}>
          <Outlet />
        </Suspense>
      </main>
      <BottomNav />
      <Tutorial />
    </div>
  )
}
