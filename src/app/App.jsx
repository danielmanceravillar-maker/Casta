import { lazy, Suspense, useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './Layout.jsx'
import { FEATURES } from '../config/features.js'
import { supabaseConfigurado } from '../lib/supabase.js'
import { useAuth } from '../features/auth/AuthProvider.jsx'
import Acceso from '../features/auth/Acceso.jsx'
import Bienvenida from '../features/bienvenida/Bienvenida.jsx'
import Registro from '../features/registro/Registro.jsx'
import Unirse from '../features/ligas/Unirse.jsx'
import UnirseGimnasio from '../features/gimnasios/UnirseGimnasio.jsx'
import MiProgreso from '../features/progreso/MiProgreso.jsx'
import SinConfiguracion from './SinConfiguracion.jsx'
import Cargando from '../components/Cargando.jsx'

// Las demás pantallas se descargan aparte (la app arranca más rápido)…
// …y en cuanto la app está quieta se precargan en segundo plano, así al tocar cualquier pestaña se abre al instante.
const PRECARGAR = [
  () => import('../features/auth/NuevaClave.jsx'),
  () => import('../features/legal/Legal.jsx'),
  () => import('../features/ligas/Ligas.jsx'),
  () => import('../features/ligas/Liga.jsx'),
  () => import('../features/gimnasios/Gimnasios.jsx'),
  () => import('../features/gimnasios/FichaGimnasio.jsx'),
  () => import('../features/gimnasios/AdminGimnasio.jsx'),
  () => import('../features/entreno/Entreno.jsx'),
  () => import('../features/entreno/Historial.jsx'),
  () => import('../features/entreno/DetalleEntreno.jsx'),
  () => import('../features/ajustes/Ajustes.jsx'),
  () => import('../features/premium/Premium.jsx'),
  () => import('../features/admin/AdminMonetizacion.jsx'),
  () => import('../features/admin/AdminRetos.jsx'),
  () => import('../features/retos/Retos.jsx'),
  () => import('../features/retos/DetalleReto.jsx'),
]
function precargarPantallas() {
  if (navigator.connection?.saveData) return
  const cola = [...PRECARGAR]
  const siguiente = (plazo) => {
    while (cola.length && (!plazo || plazo.timeRemaining() > 4)) cola.shift()().catch(() => {})
    if (cola.length) (window.requestIdleCallback ?? ((f) => setTimeout(f, 200)))(siguiente)
  }
  ;(window.requestIdleCallback ?? ((f) => setTimeout(f, 1200)))(siguiente)
}
const NuevaClave = lazy(() => import('../features/auth/NuevaClave.jsx'))
const Legal = lazy(() => import('../features/legal/Legal.jsx'))
const Ligas = lazy(() => import('../features/ligas/Ligas.jsx'))
const Liga = lazy(() => import('../features/ligas/Liga.jsx'))
const Gimnasios = lazy(() => import('../features/gimnasios/Gimnasios.jsx'))
const FichaGimnasio = lazy(() => import('../features/gimnasios/FichaGimnasio.jsx'))
const AdminGimnasio = lazy(() => import('../features/gimnasios/AdminGimnasio.jsx'))
const Entreno = lazy(() => import('../features/entreno/Entreno.jsx'))
const Historial = lazy(() => import('../features/entreno/Historial.jsx'))
const DetalleEntreno = lazy(() => import('../features/entreno/DetalleEntreno.jsx'))
const Ajustes = lazy(() => import('../features/ajustes/Ajustes.jsx'))
const Premium = lazy(() => import('../features/premium/Premium.jsx'))
const AdminMonetizacion = lazy(() => import('../features/admin/AdminMonetizacion.jsx'))
const AdminRetos = lazy(() => import('../features/admin/AdminRetos.jsx'))
const TestPendiente = lazy(() => import('../features/registro/TestPendiente.jsx'))
const Retos = lazy(() => import('../features/retos/Retos.jsx'))
const DetalleReto = lazy(() => import('../features/retos/DetalleReto.jsx'))

// Sin cuenta: la primera vez se enseña la bienvenida y después el acceso
function Inicio() {
  const [modo, setModo] = useState(() => (localStorage.getItem('casta.bienvenida') ? 'entrar' : null))
  if (!modo) {
    return <Bienvenida alTerminar={(m) => { localStorage.setItem('casta.bienvenida', 'vista'); setModo(m) }} />
  }
  return <Acceso key={modo} modoInicial={modo} />
}

export default function App() {
  const { usuario, cargando, recuperando } = useAuth()
  useEffect(() => { if (usuario) precargarPantallas() }, [usuario])

  if (!supabaseConfigurado) return <SinConfiguracion />
  if (cargando) return <Cargando />

  return (
    <Suspense fallback={<Cargando />}>
      <Routes>
        {/* Páginas legales: visibles siempre */}
        <Route path="/privacidad" element={<Legal tipo="privacidad" />} />
        <Route path="/terminos" element={<Legal tipo="terminos" />} />
        <Route path="/aviso-legal" element={<Legal tipo="aviso" />} />
        <Route path="/cookies" element={<Legal tipo="cookies" />} />
        {/* Enlace de invitación: guarda el código aunque aún no tenga cuenta */}
        <Route path="/unirse/:codigo" element={<Unirse />} />
        <Route path="/gimnasio/:codigo" element={<UnirseGimnasio />} />

        {!usuario ? (
          <Route path="*" element={<Inicio />} />
        ) : recuperando ? (
          <Route path="*" element={<NuevaClave />} />
        ) : (
          <Route element={<Registro><Layout /></Registro>}>
            <Route index element={<Navigate to="/progreso" replace />} />
            {FEATURES.progreso && <Route path="/progreso" element={<MiProgreso />} />}
            <Route path="/entreno" element={<Entreno />} />
            <Route path="/entrenos" element={<Historial />} />
            <Route path="/entrenos/:id" element={<DetalleEntreno />} />
            {FEATURES.ligas && <Route path="/ligas" element={<Ligas />} />}
            {FEATURES.ligas && <Route path="/ligas/:id" element={<Liga />} />}
            {FEATURES.gimnasios && <Route path="/gimnasios" element={<Gimnasios />} />}
            {FEATURES.gimnasios && <Route path="/gimnasios/:id" element={<FichaGimnasio />} />}
            {FEATURES.gimnasios && <Route path="/gimnasios/:id/admin" element={<AdminGimnasio />} />}
            <Route path="/ajustes" element={<Ajustes />} />
            <Route path="/premium" element={<Premium />} />
            <Route path="/admin" element={<AdminMonetizacion />} />
            <Route path="/admin/retos" element={<AdminRetos />} />
            <Route path="/test-fuerza" element={<TestPendiente />} />
            <Route path="/retos" element={<Retos />} />
            <Route path="/retos/:id" element={<DetalleReto />} />
            <Route path="*" element={<Navigate to="/progreso" replace />} />
          </Route>
        )}
      </Routes>
    </Suspense>
  )
}
