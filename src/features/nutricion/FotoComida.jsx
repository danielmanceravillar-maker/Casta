import { useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, Trash2, RotateCcw, Info } from 'lucide-react'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import { MOMENTOS } from '../../lib/calculos/comida.js'
import { escalarAlimento, aEntrada, totalDe } from './foto.js'
import * as api from './api.js'

// Reduce la foto a ~1024 px y JPEG: menos datos, más rápido y más barato
async function prepararFoto(archivo) {
  const url = URL.createObjectURL(archivo)
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url })
    const escala = Math.min(1, 1024 / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * escala); c.height = Math.round(img.height * escala)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    const dataUrl = c.toDataURL('image/jpeg', 0.8)
    return { vista: dataUrl, base64: dataUrl.split(',')[1] }
  } finally { URL.revokeObjectURL(url) }
}

// Pestaña "Foto": haces una foto, la IA estima alimentos, kcal y macros, lo revisas y lo añades
export default function FotoComida({ momento: momentoInicial, onAnadir }) {
  const camara = useRef(null), galeria = useRef(null)
  const [cupo, setCupo] = useState(null)
  const [foto, setFoto] = useState(null)
  const [nota, setNota] = useState('')
  const [estado, setEstado] = useState('inicio') // inicio | lista | analizando | resultado
  const [res, setRes] = useState(null)
  const [items, setItems] = useState([])
  const [momento, setMomento] = useState(momentoInicial)
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  useEffect(() => { api.misFotosIA().then(setCupo).catch(() => {}) }, [])
  const quedan = cupo ? Math.max(cupo.limite - cupo.usadas, 0) : null

  async function elegir(e) {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    setError(null)
    try { setFoto(await prepararFoto(f)); setEstado('lista') } catch { setError('No pude abrir esa foto. Prueba con otra.') }
  }
  async function analizar() {
    setEstado('analizando'); setError(null)
    try {
      const r = await api.analizarFoto(foto.base64, nota)
      setCupo((c) => c && { ...c, usadas: c.limite - r.quedan })
      if (!r.es_comida) { setError('No veo comida en la foto. Prueba con otra más cerca del plato.'); setEstado('lista'); return }
      setRes(r); setItems(r.alimentos); setEstado('resultado')
    } catch (err) { setError(err.message); setEstado('lista'); api.misFotosIA().then(setCupo).catch(() => {}) }
  }
  async function anadirTodo() {
    setEnviando(true)
    await onAnadir(items.filter((a) => a.cantidad_g > 0 || a.kcal > 0).map((a) => aEntrada(a, momento)))
    setEnviando(false)
  }
  const reiniciar = () => { setFoto(null); setRes(null); setItems([]); setNota(''); setError(null); setEstado('inicio') }
  const total = totalDe(items)

  return (
    <div className="space-y-3 pb-2">
      <input ref={camara} type="file" accept="image/*" capture="environment" className="hidden" onChange={elegir} />
      <input ref={galeria} type="file" accept="image/*" className="hidden" onChange={elegir} />

      {estado === 'inicio' && (
        <>
          <p className="text-xs text-suave">Haz una foto a tu plato y la IA estimará qué hay, cuánto pesa y sus calorías y macros. Luego lo revisas antes de añadirlo.</p>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => camara.current?.click()} disabled={quedan === 0} className="card-oro flex flex-col items-center gap-2 rounded-2xl py-6 text-sm font-semibold disabled:opacity-40">
              <Camera size={26} className="text-oro" /> Hacer foto</button>
            <button onClick={() => galeria.current?.click()} disabled={quedan === 0} className="card flex flex-col items-center gap-2 rounded-2xl py-6 text-sm font-semibold disabled:opacity-40">
              <ImagePlus size={26} className="text-suave" /> De la galería</button>
          </div>
        </>
      )}

      {foto && estado !== 'inicio' && (
        <div className="relative overflow-hidden rounded-2xl border border-borde">
          <img src={foto.vista} alt="Tu comida" className={`max-h-56 w-full object-cover ${estado === 'analizando' ? 'opacity-60' : ''}`} />
          {estado === 'analizando' && <div className="absolute inset-0 grid place-items-center"><span className="pildora bg-fondo/80 px-3 py-1.5 text-xs">Analizando… (unos segundos)</span></div>}
        </div>
      )}

      {estado === 'lista' && (
        <>
          <Campo etiqueta="Nota (opcional)" value={nota} maxLength={200} onChange={(e) => setNota(e.target.value)} placeholder="Con aceite de oliva, media ración…" />
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <Boton variante="borde" onClick={reiniciar} aria-label="Otra foto"><RotateCcw size={16} /></Boton>
            <Boton onClick={analizar} disabled={quedan === 0}>Analizar foto</Boton>
          </div>
        </>
      )}

      {estado === 'resultado' && res && (
        <>
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold">{res.descripcion || 'Tu comida'}</p>
            <span className={`pildora shrink-0 text-[10px] ${res.confianza === 'alta' ? 'text-progreso' : res.confianza === 'media' ? 'text-oro' : 'text-baja'}`}>confianza {res.confianza}</span>
          </div>
          <ul className="divide-y divide-borde rounded-2xl border border-borde">
            {items.map((a, i) => (
              <li key={i} className="flex items-center gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{a.nombre}</p>
                  <p className="text-[11px] text-suave">{a.kcal} kcal · P {a.proteinas_g} · C {a.carbohidratos_g} · G {a.grasas_g}</p>
                </div>
                <label className="flex items-center gap-1 text-xs text-suave">
                  <input type="number" inputMode="numeric" min={0} max={3000} value={a.cantidad_g} aria-label={`Gramos de ${a.nombre}`}
                    onChange={(e) => setItems(items.map((x, j) => (j === i ? escalarAlimento(x, e.target.value) : x)))}
                    className="w-16 rounded-lg border border-borde bg-capa px-2 py-1.5 text-right text-base text-texto outline-none focus:border-oro" />g
                </label>
                <button aria-label={`Quitar ${a.nombre}`} onClick={() => setItems(items.filter((_, j) => j !== i))} className="grid h-8 w-8 place-items-center text-suave active:text-baja"><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[['kcal', total.kcal, ''], ['Proteína', total.proteinas_g, 'g'], ['Carbos', total.carbohidratos_g, 'g'], ['Grasas', total.grasas_g, 'g']].map(([t, v, u]) => (
              <div key={t} className="rounded-xl bg-fondo py-2"><p className="font-titulo text-lg font-semibold">{v}<span className="text-xs text-suave">{u}</span></p><p className="text-[10px] text-suave">{t}</p></div>
            ))}
          </div>
          {res.aviso && <p className="flex gap-2 text-xs text-suave"><Info size={14} className="mt-0.5 shrink-0 text-oro" />{res.aviso}</p>}
          <div className="flex flex-wrap gap-1.5">
            {MOMENTOS.map((x) => (
              <button key={x.clave} onClick={() => setMomento(x.clave)} className={`rounded-full px-3 py-1 text-xs ${momento === x.clave ? 'bg-oro text-fondo' : 'bg-fondo text-suave'}`}>{x.texto}</button>
            ))}
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <Boton variante="borde" onClick={reiniciar} aria-label="Otra foto"><RotateCcw size={16} /></Boton>
            <Boton onClick={anadirTodo} disabled={enviando || !items.length}>{enviando ? 'Añadiendo…' : `Añadir todo · ${total.kcal} kcal`}</Boton>
          </div>
        </>
      )}

      {error && <p className="text-sm text-baja">{error}</p>}
      <p className="text-[11px] leading-relaxed text-tenue">
        {quedan !== null && <b className="text-suave">Te quedan {quedan} {quedan === 1 ? 'foto' : 'fotos'} hoy. </b>}
        Es una estimación: revisa los gramos antes de añadir. La foto se envía a nuestro proveedor de IA (Anthropic) solo para analizarla y no se guarda.
      </p>
    </div>
  )
}
