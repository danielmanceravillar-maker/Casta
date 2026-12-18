import { useEffect, useRef, useState } from 'react'
import { Video, BadgeCheck, Play, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import Hoja from '../../components/Hoja.jsx'

const MAX_SEG = 30
const MAX_MB = 50

// Vídeos de verificación (OPCIONALES, máx. 30 s) para los récords de este entreno.
// Con vídeo, el récord lleva la insignia azul "verificado" en los top 10 del gimnasio.
export default function VideosRecords({ series, nombres, userId }) {
  const records = series.filter((s) => s.es_record)
  const [videos, setVideos] = useState({})
  const [subiendo, setSubiendo] = useState(null)
  const [ver, setVer] = useState(null)
  const [error, setError] = useState(null)
  const input = useRef(null)
  const elegida = useRef(null)

  useEffect(() => {
    if (!records.length) return
    supabase.from('videos_verificacion').select('serie_id, ruta').in('serie_id', records.map((s) => s.id))
      .then(({ data }) => setVideos(Object.fromEntries((data ?? []).map((v) => [v.serie_id, v.ruta]))))
  }, [series]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!records.length) return null

  async function elegir(e) {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    const s = elegida.current
    if (!archivo || !s) return
    setError(null)
    if (archivo.size > MAX_MB * 1024 * 1024) return setError(`El vídeo pesa demasiado (máximo ${MAX_MB} MB).`)
    const duracion = await duracionDe(archivo)
    if (!duracion) return setError('No se pudo leer el vídeo. Prueba con otro (mp4 o mov).')
    if (duracion > MAX_SEG + 0.5) return setError(`El vídeo dura ${Math.round(duracion)} s. El máximo es ${MAX_SEG} s: recórtalo en tu galería y vuelve a intentarlo.`)
    setSubiendo(s.id)
    try {
      const ext = (archivo.name.split('.').pop() || 'mp4').toLowerCase()
      const ruta = `${userId}/${s.id}.${ext}`
      const up = await supabase.storage.from('videos').upload(ruta, archivo, { upsert: true, contentType: archivo.type || 'video/mp4' })
      if (up.error) throw up.error
      const ins = await supabase.from('videos_verificacion').upsert({ serie_id: s.id, user_id: userId, ruta, duracion_s: Math.max(1, Math.round(duracion)) }, { onConflict: 'serie_id' })
      if (ins.error) throw ins.error
      setVideos((v) => ({ ...v, [s.id]: ruta }))
    } catch (err) { setError(err.message) }
    setSubiendo(null)
  }

  async function verVideo(ruta) {
    const { data } = await supabase.storage.from('videos').createSignedUrl(ruta, 3600)
    if (data) setVer(data.signedUrl)
  }
  async function quitar(s) {
    await supabase.storage.from('videos').remove([videos[s.id]])
    await supabase.from('videos_verificacion').delete().eq('serie_id', s.id)
    setVideos((v) => { const n = { ...v }; delete n[s.id]; return n })
  }

  return (
    <section className="mt-5 rounded-2xl border border-ligas/30 bg-tarjeta p-4">
      <p className="flex items-center gap-2 font-titulo font-semibold"><Video size={17} className="text-ligas" /> Verifica tus récords</p>
      <p className="mt-1 text-xs text-suave">Opcional. Sube un vídeo corto (máx. {MAX_SEG} s) y tu récord llevará la insignia <BadgeCheck size={12} className="inline text-ligas" /> en los top 10. Solo lo ven tus ligas y tu gimnasio.</p>
      <ul className="mt-3 space-y-2">
        {records.map((s) => (
          <li key={s.id} className="flex items-center gap-2 rounded-xl bg-fondo px-3 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{nombres[s.ejercicio_id]} · {Number(s.peso_kg)} kg × {s.repeticiones}</span>
            {videos[s.id] ? <>
              <span className="flex items-center gap-1 text-xs text-ligas"><BadgeCheck size={14} /> Verificado</span>
              <button aria-label="Ver vídeo" onClick={() => verVideo(videos[s.id])} className="grid h-8 w-8 place-items-center rounded-full bg-ligas/15 text-ligas"><Play size={14} /></button>
              <button aria-label="Quitar vídeo" onClick={() => quitar(s)} className="grid h-8 w-8 place-items-center rounded-full text-suave"><Trash2 size={14} /></button>
            </> : (
              <button disabled={!!subiendo} onClick={() => { elegida.current = s; input.current?.click() }}
                className="rounded-full bg-ligas px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">{subiendo === s.id ? 'Subiendo…' : 'Subir vídeo'}</button>
            )}
          </li>
        ))}
      </ul>
      {error && <p className="mt-2 text-sm text-baja">{error}</p>}
      <input ref={input} type="file" accept="video/mp4,video/quicktime,video/webm" className="hidden" onChange={elegir} />
      {ver && <Hoja titulo="Tu vídeo" onCerrar={() => setVer(null)}><video src={ver} controls autoPlay playsInline className="mb-3 max-h-[60vh] w-full rounded-xl bg-black" /></Hoja>}
    </section>
  )
}

function duracionDe(archivo) {
  return new Promise((ok) => {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); ok(Number.isFinite(v.duration) ? v.duration : null) }
    v.onerror = () => ok(null)
    v.src = URL.createObjectURL(archivo)
  })
}
