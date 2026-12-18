import { useEffect, useRef, useState } from 'react'
import { Camera, Lock, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase.js'
import { useAuth } from '../auth/AuthProvider.jsx'
import { fechaLocal } from '../../lib/calculos/progreso.js'
import { fechaCorta } from '../../components/graficas/GraficaLinea.jsx'
import Seccion from './Seccion.jsx'

const BUCKET = 'fotos-progreso'

// Reduce la foto a 1280 px en JPEG para que suba rápido y ocupe poco
async function comprimir(archivo) {
  const img = await createImageBitmap(archivo)
  const escala = Math.min(1, 1280 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * escala); c.height = Math.round(img.height * escala)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85))
}

// Fotos de progreso PRIVADAS: solo las ve su dueño (enlaces temporales de 1 hora)
export default function Fotos({ fotos, recargar }) {
  const { usuario } = useAuth()
  const input = useRef(null)
  const [urls, setUrls] = useState({})
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState(null)
  const [grande, setGrande] = useState(null)

  useEffect(() => {
    if (!fotos.length) return
    supabase.storage.from(BUCKET).createSignedUrls(fotos.map((f) => f.ruta), 3600).then(({ data }) => {
      setUrls(Object.fromEntries((data ?? []).map((d) => [d.path, d.signedUrl])))
    })
  }, [fotos])

  async function subir(e) {
    const archivo = e.target.files?.[0]
    if (!archivo) return
    setSubiendo(true); setError(null)
    try {
      const blob = await comprimir(archivo)
      const ruta = `${usuario.id}/${Date.now()}.jpg`
      const { error: e1 } = await supabase.storage.from(BUCKET).upload(ruta, blob, { contentType: 'image/jpeg' })
      if (e1) throw e1
      const { error: e2 } = await supabase.from('fotos_progreso').insert({ user_id: usuario.id, ruta, fecha: fechaLocal() })
      if (e2) throw e2
      recargar()
    } catch (err) { setError(err.message) }
    setSubiendo(false)
    e.target.value = ''
  }

  async function borrar(f) {
    if (!window.confirm('¿Borrar esta foto? No se puede deshacer.')) return
    await supabase.storage.from(BUCKET).remove([f.ruta])
    await supabase.from('fotos_progreso').delete().eq('id', f.id)
    setGrande(null); recargar()
  }

  return (
    <Seccion titulo="Fotos de progreso" extra={<span className="flex items-center gap-1 text-[11px] text-suave"><Lock size={11} /> Solo tú las ves</span>}>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={subir} />
      <div className="grid grid-cols-3 gap-2">
        <button onClick={() => input.current.click()} disabled={subiendo}
          className="flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-oro/50 text-xs text-oro">
          <Camera size={20} />{subiendo ? 'Subiendo…' : 'Añadir'}
        </button>
        {fotos.map((f) => (
          <button key={f.id} onClick={() => setGrande(f)} className="relative aspect-[3/4] overflow-hidden rounded-xl bg-fondo">
            {urls[f.ruta] && <img src={urls[f.ruta]} alt={`Foto del ${f.fecha}`} className="h-full w-full object-cover" />}
            <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-[10px]">{fechaCorta(f.fecha)}</span>
          </button>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-baja">{error}</p>}
      {grande && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-black/90 p-4" onClick={() => setGrande(null)}>
          <img src={urls[grande.ruta]} alt="" className="max-h-[75vh] rounded-2xl" />
          <button onClick={(e) => { e.stopPropagation(); borrar(grande) }} className="flex items-center gap-2 text-sm text-baja"><Trash2 size={16} /> Borrar foto</button>
        </div>
      )}
    </Seccion>
  )
}
