import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase.js'
import Boton from '../../components/Boton.jsx'
import Campo from '../../components/Campo.jsx'
import Marca from '../../components/Marca.jsx'
import { traducirError } from './textos.js'
import { FEATURES } from '../../config/features.js'

// Pantalla de registro e inicio de sesión (email y Google)
export default function Acceso({ modoInicial = 'entrar', cabecera = null }) {
  const [modo, setModo] = useState(modoInicial) // entrar | registro | olvido
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [aviso, setAviso] = useState(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    setAviso(null)
    let respuesta
    if (modo === 'entrar') {
      respuesta = await supabase.auth.signInWithPassword({ email, password: clave })
    } else if (modo === 'registro') {
      respuesta = await supabase.auth.signUp({
        email,
        password: clave,
        // Si viene invitado, el enlace del email le devuelve a su invitación
        options: { emailRedirectTo: window.location.origin + (localStorage.getItem('casta.unirseLiga') ? `/unirse/${localStorage.getItem('casta.unirseLiga')}` : '') },
      })
      if (!respuesta.error && !respuesta.data.session) {
        setAviso({ tipo: 'ok', texto: 'Te hemos enviado un email. Ábrelo y pulsa el enlace para activar tu cuenta.' })
      }
    } else {
      respuesta = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
      if (!respuesta.error) setAviso({ tipo: 'ok', texto: 'Si el email existe, te llegará un enlace para crear una contraseña nueva.' })
    }
    if (respuesta.error) setAviso({ tipo: 'error', texto: traducirError(respuesta.error.message) })
    setEnviando(false)
  }

  async function entrarConGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setAviso({ tipo: 'error', texto: traducirError(error.message) })
  }

  const titulos = { entrar: 'Hola de nuevo', registro: 'Crea tu cuenta', olvido: 'Recupera tu contraseña' }
  const botones = { entrar: 'Entrar', registro: 'Crear cuenta', olvido: 'Enviar enlace' }

  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-10 animar-entrada">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-10 h-64 w-64 -translate-x-1/2 rounded-full bg-oro/10 blur-3xl" />
      <div className="relative flex items-center gap-3">
        <Marca tam={44} className="drop-shadow-[0_8px_24px_rgba(var(--oro-rgb),.35)]" />
        <p className="texto-oro font-titulo text-[28px] font-extrabold tracking-[0.3em]">CASTA</p>
      </div>
      <p className="relative mt-3 text-sm text-suave">Aquí cualquiera puede ganar a sus amigos.</p>
      {cabecera}

      <div className="card relative mt-8 p-5">
      <p className="eyebrow mb-1.5 text-oro/80">{modo === 'registro' ? 'Gratis · siempre' : modo === 'entrar' ? 'Bienvenido' : 'Sin problema'}</p>
      <h1 className="font-titulo text-[26px] font-bold leading-tight">{titulos[modo]}</h1>

      {modo !== 'olvido' && FEATURES.loginGoogle && (
        <>
          <Boton variante="borde" className="mt-6" onClick={entrarConGoogle} type="button">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
              <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
            </svg>
            Continuar con Google
          </Boton>
          <div className="my-6 flex items-center gap-3 text-xs text-suave">
            <span className="h-px flex-1 bg-borde" /> o con tu email <span className="h-px flex-1 bg-borde" />
          </div>
        </>
      )}

      <form onSubmit={enviar} className={`space-y-4 ${modo === 'olvido' || !FEATURES.loginGoogle ? 'mt-5' : ''}`}>
        <Campo etiqueta="Email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@email.com" />
        {modo !== 'olvido' && (
          <Campo etiqueta="Contraseña" type="password" required minLength={8}
            autoComplete={modo === 'registro' ? 'new-password' : 'current-password'}
            value={clave} onChange={(e) => setClave(e.target.value)} placeholder="Mínimo 8 caracteres" />
        )}
        {modo === 'registro' && (
          <p className="text-xs leading-relaxed text-suave">
            Al crear tu cuenta aceptas los <Link to="/terminos" className="text-oro underline">términos</Link> y
            la <Link to="/privacidad" className="text-oro underline">política de privacidad</Link>. Debes tener al menos 14 años.
          </p>
        )}
        <Boton type="submit" disabled={enviando}>{enviando ? 'Un momento…' : botones[modo]}</Boton>
      </form>

      </div>

      {aviso && (
        <p className={`relative mt-4 rounded-2xl border p-3 text-sm ${aviso.tipo === 'ok' ? 'border-progreso/40 bg-progreso/5 text-progreso' : 'border-baja/40 bg-baja/5 text-baja'}`}>
          {aviso.texto}
        </p>
      )}

      <div className="relative mt-6 space-y-2 text-center text-sm text-suave">
        {modo === 'entrar' && (
          <>
            <p>¿No tienes cuenta? <button className="font-semibold text-oro" onClick={() => setModo('registro')}>Regístrate</button></p>
            <p><button className="underline" onClick={() => setModo('olvido')}>¿Olvidaste tu contraseña?</button></p>
          </>
        )}
        {modo !== 'entrar' && (
          <p>¿Ya tienes cuenta? <button className="font-semibold text-oro" onClick={() => setModo('entrar')}>Inicia sesión</button></p>
        )}
      </div>
    </div>
  )
}
