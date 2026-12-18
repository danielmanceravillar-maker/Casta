import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './Layout.jsx'
import { FEATURES } from '../config/features.js'
import { supabaseConfigurado } from '../lib/supabase.js'
import { useAuth } from '../features/auth/AuthProvider.jsx'
import Acceso from '../features/auth/Acceso.jsx'
import NuevaClave from '../features/auth/NuevaClave.jsx'
import Registro from '../features/registro/Registro.jsx'
import Legal from '../features/legal/Legal.jsx'
import MiProgreso from '../features/progreso/MiProgreso.jsx'
import Ligas from '../features/ligas/Ligas.jsx'
import Liga from '../features/ligas/Liga.jsx'
import Unirse from '../features/ligas/Unirse.jsx'
import Gimnasios from '../features/gimnasios/Gimnasios.jsx'
import FichaGimnasio from '../features/gimnasios/FichaGimnasio.jsx'
import AdminGimnasio from '../features/gimnasios/AdminGimnasio.jsx'
import UnirseGimnasio from '../features/gimnasios/UnirseGimnasio.jsx'
import Entreno from '../features/entreno/Entreno.jsx'
import Historial from '../features/entreno/Historial.jsx'
import DetalleEntreno from '../features/entreno/DetalleEntreno.jsx'
import SinConfiguracion from './SinConfiguracion.jsx'
import Cargando from '../components/Cargando.jsx'

export default function App() {
  const { usuario, cargando, recuperando } = useAuth()

  if (!supabaseConfigurado) return <SinConfiguracion />
  if (cargando) return <Cargando />

  return (
    <Routes>
      {/* Páginas legales: visibles siempre */}
      <Route path="/privacidad" element={<Legal tipo="privacidad" />} />
      <Route path="/terminos" element={<Legal tipo="terminos" />} />
      {/* Enlace de invitación: guarda el código aunque aún no tenga cuenta */}
      <Route path="/unirse/:codigo" element={<Unirse />} />
      <Route path="/gimnasio/:codigo" element={<UnirseGimnasio />} />

      {!usuario ? (
        <Route path="*" element={<Acceso />} />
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
          <Route path="*" element={<Navigate to="/progreso" replace />} />
        </Route>
      )}
    </Routes>
  )
}
