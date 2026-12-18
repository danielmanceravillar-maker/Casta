import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { fechaLocal } from '../../lib/calculos/progreso.js'
import { saludConectada, sincronizarSalud } from '../../lib/salud.js'

const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data }

// Carga todos los datos de "Mi progreso" de una vez y comprueba logros nuevos
export function useProgreso() {
  const { usuario } = useAuth()
  const [datos, setDatos] = useState(null)
  const [nuevosLogros, setNuevosLogros] = useState([])
  const [error, setError] = useState(null)

  const cargar = useCallback(async () => {
    try {
      // App nativa con Apple Salud / Health Connect conectado: trae los últimos 7 días antes de cargar
      if (saludConectada()) await sincronizarSalud(usuario.id).catch((e) => console.warn('Salud', e))
      const nuevos = (await supabase.rpc('comprobar_logros')).data ?? []
      const [perfil, series, tests, entrenos, medidas, actividad, logros, mios, fotos] = await Promise.all([
        supabase.from('perfiles').select('alias, sexo, peso_kg, dias_entreno_semana, fuerza_relativa_base, objetivo_kcal, objetivo_proteina_g').eq('id', usuario.id).single().then(ok),
        supabase.from('series').select('ejercicio_id, peso_kg, peso_corporal_kg, repeticiones, rm_estimado, es_record, creado_en, entrenamientos(fecha), ejercicios(nombre, grupo_muscular, musculos_secundarios, creado_por)').limit(10000).then(ok),
        supabase.from('tests_fuerza').select('ejercicio_id, rm_estimado, creado_en, ejercicios(nombre)').then(ok),
        supabase.from('entrenamientos').select('id, fecha, duracion_min, kcal_estimadas').then(ok),
        supabase.from('medidas_corporales').select('*').order('fecha').then(ok),
        supabase.from('actividad_diaria').select('*').order('fecha').then(ok),
        supabase.from('logros').select('*').then(ok),
        supabase.from('logros_usuario').select('logro_id, conseguido_en').eq('user_id', usuario.id).then(ok),
        supabase.from('fotos_progreso').select('*').order('fecha', { ascending: false }).then(ok),
      ])
      setDatos({
        perfil,
        series: series.map((s) => ({
          fecha: s.entrenamientos?.fecha, ejercicio_id: s.ejercicio_id, nombre: s.ejercicios?.nombre,
          grupo: s.ejercicios?.grupo_muscular, secundarios: s.ejercicios?.musculos_secundarios ?? [],
          peso_kg: Number(s.peso_kg), peso_corporal_kg: Number(s.peso_corporal_kg || 0), repeticiones: s.repeticiones,
          rm: Number(s.rm_estimado), es_record: s.es_record, creado_en: s.creado_en,
        })).filter((s) => s.fecha),
        tests: tests.map((t) => ({ ejercicio_id: t.ejercicio_id, nombre: t.ejercicios?.nombre, rm: Number(t.rm_estimado), fecha: fechaLocal(new Date(t.creado_en)) })),
        entrenos, medidas, actividad, fotos,
        logros: logros.map((l) => ({ ...l, conseguido: mios.find((m) => m.logro_id === l.id)?.conseguido_en ?? null })),
      })
      if (nuevos.length) setNuevosLogros(logros.filter((l) => nuevos.includes(l.id)))
    } catch (e) { setError(e.message) }
  }, [usuario.id])

  useEffect(() => { cargar() }, [cargar])
  return { datos, error, recargar: cargar, nuevosLogros, limpiarLogros: () => setNuevosLogros([]) }
}
