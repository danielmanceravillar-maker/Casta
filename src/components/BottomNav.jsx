import { useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { TrendingUp, Trophy, Building2, UserRound, Dumbbell } from 'lucide-react'
import { FEATURES } from '../config/features.js'
import { leerActivo } from '../features/entreno/activo.js'

// Barra inferior flotante tipo "dock": 4 secciones y, en el centro, el botón dorado de Entrenar
// (siempre al alcance del pulgar y sin tapar el contenido).
const IZQ = [
  { clave: 'progreso', ruta: '/progreso', texto: 'Progreso', Icono: TrendingUp },
  { clave: 'ligas', ruta: '/ligas', texto: 'Ligas', Icono: Trophy },
]
const DER = [
  { clave: 'gimnasios', ruta: '/gimnasios', texto: 'Gimnasios', Icono: Building2 },
  { clave: 'ajustes', ruta: '/ajustes', texto: 'Perfil', Icono: UserRound, siempre: true },
]

function Item({ clave, ruta, texto, Icono }) {
  return (
    <NavLink to={ruta} data-tutorial={clave}
      className={({ isActive }) => `group relative flex flex-1 flex-col items-center gap-1 py-2 text-[10.5px] font-semibold tracking-wide ${isActive ? 'text-oro' : 'text-tenue hover:text-suave'}`}>
      {({ isActive }) => (
        <>
          <span key={String(isActive)} className={isActive ? 'nav-icono-activo' : ''}><Icono size={22} strokeWidth={isActive ? 2.1 : 1.7} /></span>
          {texto}
        </>
      )}
    </NavLink>
  )
}

export default function BottomNav() {
  const { pathname } = useLocation()
  const enCurso = Boolean(leerActivo()?.id)
  const enEntreno = pathname === '/entreno'
  const ver = (s) => s.siempre || FEATURES[s.clave]
  // Indicador que se desliza de una sección a otra (con un pequeño rebote)
  const caja = useRef(null)
  const [ind, setInd] = useState(null)
  useLayoutEffect(() => {
    const el = caja.current?.querySelector('a[aria-current="page"][data-tutorial]:not([data-tutorial="entrenar"])')
    setInd(el ? { x: el.offsetLeft + el.offsetWidth / 2 } : null)
  }, [pathname])
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]" aria-label="Secciones">
      <div className="relative mx-auto flex max-w-md items-stretch rounded-[26px] border border-white/[.07] bg-[#0F0F11]/85 px-1 pt-2 shadow-[0_20px_50px_-10px_rgba(0,0,0,.9),inset_0_1px_0_rgba(255,255,255,.06)] backdrop-blur-xl" ref={caja}>
        <span aria-hidden="true" className="nav-indicador" style={{ transform: `translateX(${(ind?.x ?? 0) - 14}px)`, opacity: ind ? 1 : 0 }} />
        <span aria-hidden="true" className="nav-halo" style={{ transform: `translateX(${(ind?.x ?? 0) - 32}px)`, opacity: ind ? 1 : 0 }} />
        {IZQ.filter(ver).map((s) => <Item key={s.clave} {...s} />)}
        <div className="flex w-[76px] shrink-0 justify-center">
          <Link to="/entreno" data-tutorial="entrenar" aria-label={enCurso ? 'Continuar entreno' : 'Entrenar'}
            className={`-mt-7 grid h-[62px] w-[62px] place-items-center rounded-full border-4 border-fondo bg-oro text-fondo ${enCurso && !enEntreno ? 'latido' : 'shadow-[0_12px_30px_-8px_rgba(var(--oro-rgb),.6)]'}`}>
            <Dumbbell size={26} strokeWidth={2.3} />
          </Link>
        </div>
        {DER.filter(ver).map((s) => <Item key={s.clave} {...s} />)}
      </div>
      {enCurso && !enEntreno && (
        <p className="pointer-events-none absolute left-1/2 top-[-14px] -translate-x-1/2 rounded-full bg-oro px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-fondo">En curso</p>
      )}
    </nav>
  )
}
