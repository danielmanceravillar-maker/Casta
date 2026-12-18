import { Outlet } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import BottomNav from '../components/BottomNav.jsx'
import BotonEntrenar from '../components/BotonEntrenar.jsx'
import { useAuth } from '../features/auth/AuthProvider.jsx'

export default function Layout() {
  const { salir } = useAuth()
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3">
        <span className="font-titulo text-xl font-extrabold tracking-[0.3em] text-oro">CASTA</span>
        <button onClick={salir} className="flex items-center gap-1 text-xs text-suave hover:text-texto" aria-label="Cerrar sesión">
          <LogOut size={16} /> Salir
        </button>
      </header>
      <main className="flex-1 px-5 pb-44">
        <Outlet />
      </main>
      <BotonEntrenar />
      <BottomNav />
    </div>
  )
}
