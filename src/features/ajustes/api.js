import { supabase } from '../../lib/supabase.js'

export async function miPerfil(id) {
  const { data, error } = await supabase.from('perfiles').select('id, alias, visibilidad, tutorial_visto_en').eq('id', id).single()
  if (error) throw error
  return data
}

export async function guardarPerfil(id, cambios) {
  const { error } = await supabase.from('perfiles').update(cambios).eq('id', id)
  if (!error) return null
  if (error.message.includes('perfiles_alias_key')) return 'Ese alias ya lo tiene otra persona.'
  return error.message
}

// RGPD: descarga un archivo con todos tus datos
export async function descargarMisDatos() {
  const { data, error } = await supabase.rpc('exportar_mis_datos')
  if (error) throw error
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(blob)
  enlace.download = `casta-mis-datos-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(enlace.href), 5000)
}

// RGPD: borra la cuenta, sus fotos, sus vídeos y todos sus datos
export async function borrarMiCuenta(id) {
  const [{ data: fotos }, { data: videos }] = await Promise.all([
    supabase.from('fotos_progreso').select('ruta').eq('user_id', id),
    supabase.from('videos_verificacion').select('ruta').eq('user_id', id),
  ])
  if (fotos?.length) await supabase.storage.from('fotos-progreso').remove(fotos.map((f) => f.ruta))
  if (videos?.length) await supabase.storage.from('videos').remove(videos.map((v) => v.ruta))
  const { error } = await supabase.rpc('borrar_mi_cuenta')
  if (error) throw error
  localStorage.clear()
  await supabase.auth.signOut()
}

export async function marcarTutorialVisto(id) {
  await supabase.from('perfiles').update({ tutorial_visto_en: new Date().toISOString() }).eq('id', id)
}
