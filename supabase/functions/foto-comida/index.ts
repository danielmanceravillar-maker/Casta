// =====================================================================
// CASTA · Función "foto-comida" (Fase 11). La llama la app con la sesión del usuario.
// Recibe una foto (JPEG en base64), la analiza con Claude y devuelve alimentos, kcal y macros.
// LA FOTO NO SE GUARDA: solo se apunta el uso (tokens y coste) en "usos_ia".
// Límites: interruptor general, fotos al día por persona y presupuesto mensual total.
// La clave ANTHROPIC_API_KEY vive en los secretos de Supabase, nunca en la app.
// Al desplegar se suben lib/admin.ts y lib/ia.ts
// =====================================================================
import Anthropic from 'npm:@anthropic-ai/sdk@1.22.0'
import { clienteAdmin } from './lib/admin.ts'
import { costeUsd, limpiarAnalisis, ESQUEMA, INSTRUCCIONES, PRECIOS } from './lib/ia.ts'

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
const MAX_BASE64 = 2_000_000 // ≈ 1,5 MB de foto (la app la reduce antes a ~1024 px)

const hoyEs = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date())

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)
  const admin = clienteAdmin()
  try {
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '')
    const { data: { user } } = await admin.auth.getUser(token)
    if (!user) return json({ error: 'Inicia sesión primero' }, 401)

    const cuerpo = await req.json().catch(() => ({}))
    const foto = typeof cuerpo?.foto === 'string' ? cuerpo.foto.replace(/^data:image\/\w+;base64,/, '') : ''
    const tipo = ['image/jpeg', 'image/png', 'image/webp'].includes(cuerpo?.tipo) ? cuerpo.tipo : 'image/jpeg'
    const nota = typeof cuerpo?.nota === 'string' ? cuerpo.nota.slice(0, 200).trim() : ''
    if (!foto || foto.length > MAX_BASE64 || !/^[A-Za-z0-9+/=]+$/.test(foto.slice(0, 2000))) return json({ error: 'La foto no es válida o es demasiado grande.' }, 400)

    const [{ data: ajustes }, { data: esAdmin }, { data: premium }] = await Promise.all([
      admin.from('ajustes_app').select('*').single(),
      admin.from('administradores').select('user_id').eq('user_id', user.id).maybeSingle(),
      admin.rpc('es_premium', { p_user: user.id }),
    ])
    if (!ajustes) return json({ error: 'No se pudo leer la configuración.' }, 500)
    if (!ajustes.foto_ia_activa && !esAdmin) return json({ error: 'El análisis por foto todavía no está disponible.' }, 403)

    // 1) Límite diario por persona
    const limite = esAdmin ? 50 : premium ? ajustes.foto_ia_premium_dia : ajustes.foto_ia_gratis_dia
    const { count: usadas } = await admin.from('usos_ia').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('dia', hoyEs()).or('resultado.neq.error,coste_usd.gt.0') // los fallos que no cuestan no gastan foto
    if ((usadas ?? 0) >= limite) return json({ error: `Has usado tus ${limite} fotos de hoy. Mañana tendrás más.`, codigo: 'limite_dia' }, 429)

    // 2) Presupuesto mensual total (se cuenta 1 $ ≈ 1 €, así se para un poco antes de llegar)
    const inicioMes = hoyEs().slice(0, 8) + '01'
    const { data: gastos } = await admin.from('usos_ia').select('coste_usd').gte('dia', inicioMes)
    const gastadoCent = (gastos ?? []).reduce((s: number, g: any) => s + Number(g.coste_usd), 0) * 100
    if (gastadoCent >= ajustes.foto_ia_presupuesto_mes_cent) return json({ error: 'El análisis por foto ha llegado a su límite de este mes. Puedes añadir la comida a mano.', codigo: 'presupuesto' }, 429)

    const clave = Deno.env.get('ANTHROPIC_API_KEY')
    if (!clave) return json({ error: 'El análisis por foto aún no está configurado.' }, 503)

    // 3) Llamada a Claude
    const modelo: string = PRECIOS[ajustes.foto_ia_modelo] ? ajustes.foto_ia_modelo : 'claude-opus-5-5'
    const client = new Anthropic({ apiKey: clave, maxRetries: 1, timeout: 60_000 })
    const conFallback = modelo !== 'claude-haiku-5-5' // Haiku no tiene respaldo en el servidor
    const peticion: any = {
      model: modelo,
      max_tokens: 4000,
      system: INSTRUCCIONES,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: ESQUEMA } },
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: tipo, data: foto } },
          { type: 'text', text: nota ? `Nota de la persona: ${nota}` : 'Analiza esta comida.' },
        ],
      }],
      ...(conFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {}),
    }

    let resp: any
    try {
      resp = await client.beta.messages.create(peticion)
    } catch (e) {
      console.error('foto-comida claude', e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e)
      await admin.from('usos_ia').insert({ user_id: user.id, modelo, resultado: 'error' })
      if (e instanceof Anthropic.RateLimitError) return json({ error: 'Hay mucha gente usando la foto ahora mismo. Prueba en un minuto.' }, 503)
      return json({ error: 'No se pudo analizar la foto. Prueba otra vez o añádela a mano.' }, 502)
    }

    const modeloUsado = PRECIOS[resp.model] ? resp.model : modelo
    const tokensEntrada = (resp.usage?.input_tokens ?? 0) + (resp.usage?.cache_creation_input_tokens ?? 0) + (resp.usage?.cache_read_input_tokens ?? 0)
    const tokensSalida = resp.usage?.output_tokens ?? 0
    const uso = { user_id: user.id, modelo: modeloUsado, tokens_entrada: tokensEntrada, tokens_salida: tokensSalida, coste_usd: costeUsd(modeloUsado, tokensEntrada, tokensSalida) }

    if (resp.stop_reason === 'refusal') {
      await admin.from('usos_ia').insert({ ...uso, resultado: 'rechazo' })
      return json({ error: 'No se pudo analizar esta foto. Prueba con otra o añádela a mano.' }, 422)
    }
    const texto = (resp.content ?? []).find((b: any) => b.type === 'text')?.text ?? ''
    let analisis
    try { analisis = limpiarAnalisis(JSON.parse(texto)) } catch {
      await admin.from('usos_ia').insert({ ...uso, resultado: 'error' })
      return json({ error: 'No se pudo leer el resultado. Prueba otra vez.' }, 502)
    }
    await admin.from('usos_ia').insert({ ...uso, resultado: analisis.es_comida ? 'ok' : 'no_comida' })
    return json({ ...analisis, quedan: Math.max(limite - (usadas ?? 0) - 1, 0) })
  } catch (e) {
    console.error('foto-comida', e)
    return json({ error: 'Algo ha fallado. Prueba otra vez.' }, 500)
  }
})
