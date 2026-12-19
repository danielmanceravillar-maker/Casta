import { describe, it, expect } from 'vitest'
import { ordenarLiga, adelantos, situacion, elegirLigaDomingo, textoDomingo, textoAdelanto } from './competicion.js'

const miembros = [{ user_id: 'a', alias: 'ana' }, { user_id: 'b', alias: 'beto' }, { user_id: 'c', alias: 'carla' }]

describe('ordenarLiga', () => {
  it('ordena por puntos y desempata por alias', () => {
    const r = ordenarLiga(miembros, new Map([['a', 100], ['b', 300], ['c', 100]]))
    expect(r.map((f) => [f.user_id, f.puesto])).toEqual([['b', 1], ['a', 2], ['c', 3]])
  })
  it('quien no tiene puntos cuenta como 0', () => {
    expect(ordenarLiga(miembros, new Map([['c', 5]]))[0].user_id).toBe('c')
  })
})

describe('adelantos', () => {
  it('detecta quién te ha pasado', () => {
    const antes = new Map([['a', 1], ['b', 2], ['c', 3]])
    const ahora = ordenarLiga(miembros, new Map([['a', 200], ['b', 250], ['c', 10]]))
    expect(adelantos(antes, ahora)).toEqual([{ user_id: 'a', puesto: 2, antes: 1, rival: { user_id: 'b', alias: 'beto' } }])
  })
  it('sin cálculo anterior no avisa', () => {
    const ahora = ordenarLiga(miembros, new Map([['b', 250]]))
    expect(adelantos(new Map(), ahora)).toEqual([])
  })
  it('si dos te pasan nombra al que está justo encima', () => {
    const antes = new Map([['a', 1], ['b', 2], ['c', 3]])
    const ahora = ordenarLiga(miembros, new Map([['a', 10], ['b', 300], ['c', 200]]))
    const r = adelantos(antes, ahora)
    expect(r.find((x) => x.user_id === 'a').rival.alias).toBe('carla')
  })
  it('un rival sin puntos no cuenta', () => {
    const antes = new Map([['a', 1], ['b', 2]])
    const ahora = [{ user_id: 'b', alias: 'b', total: 0, puesto: 1 }, { user_id: 'a', alias: 'a', total: 0, puesto: 2 }]
    expect(adelantos(antes, ahora)).toEqual([])
  })
})

describe('aviso del domingo', () => {
  const ordenada = ordenarLiga(miembros, new Map([['a', 500], ['b', 460], ['c', 300]]))
  it('situación de cada puesto', () => {
    expect(situacion(ordenada, 'a')).toEqual({ puesto: 1, total: 500, ventaja: 40 })
    expect(situacion(ordenada, 'c')).toEqual({ puesto: 3, total: 300, faltan: 160 })
    expect(situacion([ordenada[0]], 'a')).toBeNull()
  })
  it('texto "Vas 3º, te faltan X puntos para el 2º"', () => {
    expect(textoDomingo({ liga: 'Los del barrio', sit: { puesto: 3, faltan: 40 } }).cuerpo)
      .toBe('Vas 3º en Los del barrio, te faltan 40 puntos para el 2º.')
    expect(textoDomingo({ liga: 'L', sit: { puesto: 1, ventaja: 1 } }).cuerpo).toContain('1 punto de ventaja')
    expect(textoDomingo({ liga: 'L', sit: { puesto: 2, faltan: 0 } }).cuerpo).toContain('empatado')
  })
  it('elige la liga donde estás más cerca de subir', () => {
    const r = elegirLigaDomingo([
      { liga: 'A', sit: { puesto: 1, ventaja: 10 } },
      { liga: 'B', sit: { puesto: 4, faltan: 90 } },
      { liga: 'C', sit: { puesto: 2, faltan: 15 } },
      { liga: 'D', sit: null },
    ])
    expect(r.liga).toBe('C')
    expect(elegirLigaDomingo([{ liga: 'A', sit: { puesto: 1, ventaja: 50 } }, { liga: 'B', sit: { puesto: 1, ventaja: 5 } }]).liga).toBe('B')
    expect(elegirLigaDomingo([])).toBeNull()
  })
  it('texto de adelantamiento', () => {
    expect(textoAdelanto('beto', 'Los del barrio', 2).titulo).toBe('beto te ha adelantado en Los del barrio')
  })
})
