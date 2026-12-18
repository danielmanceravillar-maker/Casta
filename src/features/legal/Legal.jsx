import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { LEGAL } from './textos.js'

// Páginas legales: privacidad, términos, aviso legal y cookies
export default function Legal({ tipo }) {
  const t = LEGAL[tipo]
  const navegar = useNavigate()
  useEffect(() => { window.scrollTo(0, 0) }, [tipo])

  return (
    <div className="mx-auto max-w-md px-6 pb-16 pt-[max(1.5rem,env(safe-area-inset-top))] animar-entrada">
      <button onClick={() => (window.history.length > 1 ? navegar(-1) : navegar('/'))} className="flex items-center gap-1 text-sm text-oro">
        <ArrowLeft size={16} /> Volver
      </button>
      <h1 className="mt-5 font-titulo text-3xl font-bold">{t.titulo}</h1>
      <p className="mt-3 text-sm leading-relaxed text-suave">{t.intro}</p>

      <div className="mt-8 space-y-7">
        {t.secciones.map((s) => (
          <section key={s.t}>
            <h2 className="font-titulo text-base font-semibold">{s.t}</h2>
            <div className="mt-2 space-y-3 text-sm leading-relaxed text-suave">
              {s.p.map((p, i) => (typeof p === 'string' ? <p key={i}>{p}</p> : (
                <ul key={i} className="space-y-2">
                  {p.lista.map((l) => (
                    <li key={l} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-oro" /><span>{l}</span></li>
                  ))}
                </ul>
              )))}
            </div>
          </section>
        ))}
      </div>

      <p className="mt-10 text-xs text-suave/70">{t.pie}</p>
      <nav className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-xs text-suave">
        {[['privacidad', 'Privacidad'], ['terminos', 'Términos'], ['aviso-legal', 'Aviso legal'], ['cookies', 'Cookies']].map(([r, n]) => (
          <Link key={r} to={`/${r}`} className="underline">{n}</Link>
        ))}
      </nav>
    </div>
  )
}
