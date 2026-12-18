import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, Gift, CalendarDays, Users, Target, ExternalLink, CheckCircle2, ScrollText, LogOut, Info } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider.jsx'
import { estiloMarca } from '../../lib/ui/marca.js'
import Cargando from '../../components/Cargando.jsx'
import Boton from '../../components/Boton.jsx'
import Hoja from '../../components/Hoja.jsx'
import { fechaBonita } from '../ligas/fechas.js'
import { LogoPatrocinador } from './Retos.jsx'
import * as api from './api.js'

// Pantalla de un reto patrocinado: marca, objetivo, bases, unirse y progreso
export default function DetalleReto() {
  const { id } = useParams()
  const { usuario } = useAuth()
  const [x, setX] = useState(undefined)
  const [error, setError] = useState(null)
  const [hoja, setHoja] = useState(null)
  const [bases, setBases] = useState(false)
  const contado = useRef(false)

  const cargar = () => api.misRetos().then((l) => setX(l.find((r) => r.reto.id === id) ?? null)).catch((e) => setError(e.message))
  useEffect(() => { cargar() }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (x && !contado.current) { contado.current = true; api.evento(id, 'vista') } }, [x, id])

  if (error) return <p className="rounded-xl border border-baja/40 p-3 text-sm text-baja">{error}</p>
  if (x === undefined) return <Cargando />
  if (x === null) return (
    <div className="space-y-4"><Volver />
      <p className="card p-6 text-center text-sm text-suave">Este reto no existe, ya terminó o no está disponible para tu provincia o gimnasio.</p></div>
  )

  const { reto: r, patrocinador: p, mia } = x
  const tipo = api.TIPOS[r.tipo]
  const abierto = r.estado === 'activo'
  const pct = mia ? Math.min(100, Math.round((Number(mia.progreso) / Number(r.objetivo)) * 100)) : 0
  const quedan = api.diasRestantes(r.fin)
  const completo = r.max_participantes && x.participantes >= r.max_participantes

  return (
    <div style={estiloMarca(p?.color)} className="space-y-4 pb-6">
      <Volver />
      {/* Cabecera con la marca */}
      <section className="card-oro relative overflow-hidden p-5">
        <div className="flex items-center gap-3">
          <LogoPatrocinador p={p} tam="h-14 w-14" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-oro">Reto {p?.nombre}</p>
            <h1 className="font-titulo text-[22px] font-bold leading-tight">{r.titulo}</h1>
          </div>
        </div>
        <p className="mt-3 whitespace-pre-line text-sm text-suave">{r.descripcion}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Dato Icono={Target} t="Objetivo" v={tipo?.frase(Number(r.objetivo))} />
          <Dato Icono={CalendarDays} t="Fechas" v={`${fechaBonita(r.inicio)} – ${fechaBonita(r.fin)}`} d={abierto ? (quedan === 0 ? 'Hoy es el último día' : `Quedan ${quedan} días`) : 'Terminado'} />
          {r.premio && <Dato Icono={Gift} t="Premio" v={r.premio} ancho />}
          <Dato Icono={Users} t="Participan" v={`${x.participantes}${r.max_participantes ? ` de ${r.max_participantes}` : ''}`} d={`${x.completados} ya lo han completado`} ancho={!r.premio} />
        </div>
      </section>

      {/* Mi progreso / unirme */}
      {mia ? (
        <section className="card p-5">
          <p className="eyebrow">Tu progreso</p>
          <p className="cifra mt-2 text-3xl">{Number(mia.progreso).toLocaleString('es-ES')}<span className="ml-1 text-sm font-normal tracking-normal text-suave">de {Number(r.objetivo).toLocaleString('es-ES')} {tipo?.unidad}</span></p>
          <div className="barra mt-3 h-2.5"><span className="bg-oro" style={{ width: `${pct}%` }} /></div>
          {mia.completado_en
            ? <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-progreso"><CheckCircle2 size={16} /> ¡Reto completado el {fechaBonita(mia.completado_en.slice(0, 10))}!</p>
            : <p className="mt-3 text-xs text-suave">Cuentan los entrenos que guardes entre el {fechaBonita(r.inicio)} y el {fechaBonita(r.fin)}. Se actualiza al abrir esta pantalla.</p>}
        </section>
      ) : abierto ? (
        <Boton disabled={completo} onClick={() => setHoja('unirse')}>{completo ? 'El reto está completo' : 'Unirme al reto'}</Boton>
      ) : null}

      {p?.web && (
        <a href={p.web} target="_blank" rel="noopener noreferrer sponsored" onClick={() => api.evento(id, 'clic')}
          className="card flex items-center justify-between p-4 text-sm"><span>Conoce a <b>{p.nombre}</b></span><ExternalLink size={16} className="text-oro" /></a>
      )}

      {/* Bases */}
      <section className="card p-5">
        <button onClick={() => setBases(!bases)} className="flex w-full items-center justify-between" aria-expanded={bases}>
          <span className="eyebrow flex items-center gap-2"><ScrollText size={13} /> Bases y condiciones</span>
          <span className="text-xs text-oro">{bases ? 'Ocultar' : 'Leer'}</span>
        </button>
        {bases && <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-suave">{r.condiciones}</p>}
      </section>

      <p className="flex gap-2 text-[11px] text-tenue"><Info size={13} className="shrink-0" /> Este reto no da puntos de liga. {p?.nombre} solo recibe datos de conjunto (cuántas personas participan), nunca tu nombre, tu email ni tus datos de salud.</p>

      {mia && abierto && <button onClick={() => setHoja('salir')} className="mx-auto flex items-center gap-1.5 text-xs text-suave"><LogOut size={13} /> Salir del reto</button>}

      {hoja === 'unirse' && <Unirse r={r} p={p} onCerrar={() => setHoja(null)} onHecho={() => { setHoja(null); cargar() }} />}
      {hoja === 'salir' && (
        <Hoja titulo="Salir del reto" onCerrar={() => setHoja(null)}>
          <div className="space-y-3 pb-2">
            <p className="text-sm text-suave">Dejarás de participar y se borrará tu progreso en este reto. Tus entrenos no se tocan.</p>
            <Boton variante="peligro" onClick={async () => { await api.salir(id, usuario.id); setHoja(null); cargar() }}><LogOut size={16} /> Salir</Boton>
          </div>
        </Hoja>
      )}
    </div>
  )
}

function Volver() {
  return <Link to="/retos" className="inline-flex items-center gap-2 text-sm text-suave"><span className="icono-chip h-9 w-9"><ChevronLeft size={18} /></span> Retos</Link>
}

function Dato({ Icono, t, v, d, ancho }) {
  return (
    <div className={`rounded-xl border border-white/5 bg-capa p-3 ${ancho ? 'col-span-2' : ''}`}>
      <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-suave"><Icono size={12} className="text-oro" /> {t}</p>
      <p className="mt-1.5 text-sm font-semibold leading-snug">{v}</p>
      {d && <p className="mt-0.5 text-[11px] text-tenue">{d}</p>}
    </div>
  )
}

function Unirse({ r, p, onCerrar, onHecho }) {
  const [acepto, setAcepto] = useState(false)
  const [contacto, setContacto] = useState(false)
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)
  return (
    <Hoja titulo="Unirme al reto" onCerrar={onCerrar}>
      <div className="space-y-4 pb-2">
        <div className="max-h-40 overflow-y-auto rounded-xl border border-borde bg-capa p-3 text-[11px] leading-relaxed text-suave whitespace-pre-line">{r.condiciones}</div>
        <Casilla v={acepto} onCambio={setAcepto}>He leído y acepto las <b className="text-texto">bases del reto</b> de {p?.nombre}. <span className="text-baja">*</span></Casilla>
        {r.premio && (
          <Casilla v={contacto} onCambio={setContacto}>
            <b className="text-texto">Opcional:</b> si gano un premio, CASTA puede escribirme a mi email para entregármelo. Mi email no se da a la marca sin mi permiso.
          </Casilla>
        )}
        {r.premio && !contacto && <p className="text-[11px] text-tenue">Sin esta casilla puedes participar igual, pero no podremos avisarte si ganas.</p>}
        {error && <p className="text-sm text-baja">{error}</p>}
        <Boton disabled={!acepto || enviando} onClick={async () => {
          setEnviando(true); setError(null)
          try { await api.unirse(r.id, contacto); onHecho() } catch (e) { setError(e.message); setEnviando(false) }
        }}>{enviando ? 'Un momento…' : 'Aceptar y unirme'}</Boton>
      </div>
    </Hoja>
  )
}

function Casilla({ v, onCambio, children }) {
  return (
    <label className="flex cursor-pointer gap-3 text-sm text-suave">
      <input type="checkbox" checked={v} onChange={(e) => onCambio(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-oro)]" />
      <span>{children}</span>
    </label>
  )
}
