import { NavLink } from 'react-router-dom'
import { TrendingUp, Trophy, Building2 } from 'lucide-react'
import { FEATURES } from '../config/features.js'

// Barra de navegación inferior con las tres secciones de la app
const SECCIONES = [
  { clave: 'progreso', ruta: '/progreso', texto: 'Mi progreso', Icono: TrendingUp },
  { clave: 'ligas', ruta: '/ligas', texto: 'Ligas', Icono: Trophy },
  { clave: 'gimnasios', ruta: '/gimnasios', texto: 'Gimnasios', Icono: Building2 },
]

export default function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-borde bg-fondo/90 backdrop-blur">
      <ul className="mx-auto flex max-w-md justify-around pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
        {SECCIONES.filter((s) => FEATURES[s.clave]).map(({ clave, ruta, texto, Icono }) => (
          <li key={ruta}>
            <NavLink
              to={ruta}
              data-tutorial={clave}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-4 py-1 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-oro' : 'text-suave hover:text-texto'
                }`
              }
            >
              <Icono size={22} strokeWidth={1.75} />
              {texto}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
