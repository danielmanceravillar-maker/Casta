import { describe, it, expect } from 'vitest'
import { puntuacionGimnasio, clasificar, estadoProvincia, CONFIG_GIMNASIOS } from './gimnasios.js'

const u = (i, extra = {}) => ({ user_id: `u${i}`, alias: `Atleta${i}`, publico: true, activo: true, fuerzaRelativa: 300, progreso: 200, consistencia: 230, sesiones: 3, verificado: false, ...extra })

describe('Puntuación de un gimnasio (40/30/30)', () => {
  it('aplica la fórmula 40 % fuerza + 30 % progreso + 30 % participación', () => {
    const g = puntuacionGimnasio([u(1), u(2), u(3, { activo: false }), u(4, { activo: false })])
    expect(g.fuerza).toBe(60)          // 300 / 500
    expect(g.progreso).toBe(50)        // 200 / 400
    expect(g.participacion).toBe(50)   // 2 de 4 activos
    expect(g.total).toBe(54)           // 0,4·60 + 0,3·50 + 0,3·50
  })
  it('la fuerza solo usa la media del top 10', () => {
    const lista = [...Array.from({ length: 10 }, (_, i) => u(i, { fuerzaRelativa: 400 })), u(99, { fuerzaRelativa: 100 })]
    expect(puntuacionGimnasio(lista).fuerza_media).toBe(400)
  })
  it('con menos de 10 activos es provisional; con 10, oficial', () => {
    expect(puntuacionGimnasio(Array.from({ length: 9 }, (_, i) => u(i))).oficial).toBe(false)
    expect(puntuacionGimnasio(Array.from({ length: 10 }, (_, i) => u(i))).oficial).toBe(true)
  })
  it('los privados cuentan para la media pero no salen en los top 10', () => {
    const g = puntuacionGimnasio([u(1, { publico: false, fuerzaRelativa: 450 }), u(2)])
    expect(g.tops.fuerza.map((t) => t.user_id)).toEqual(['u2'])
    expect(g.fuerza_media).toBe(375)
  })
  it('los tops tienen como máximo 10 personas y van ordenados', () => {
    const g = puntuacionGimnasio(Array.from({ length: 15 }, (_, i) => u(i, { progreso: i * 10 })))
    expect(g.tops.progreso).toHaveLength(10)
    expect(g.tops.progreso[0].valor).toBe(140)
  })
  it('si el vídeo es obligatorio, solo entran verificados en el top de fuerza', () => {
    const g = puntuacionGimnasio([u(1, { verificado: true }), u(2)], { ...CONFIG_GIMNASIOS, videoObligatorioTop10: true })
    expect(g.tops.fuerza.map((t) => t.user_id)).toEqual(['u1'])
  })
  it('sin usuarios, todo a 0', () => expect(puntuacionGimnasio([]).total).toBe(0))
})

describe('Clasificación y provincias', () => {
  it('oficiales primero y los provisionales sin puesto', () => {
    const c = clasificar([{ nombre: 'A', total: 90, oficial: false }, { nombre: 'B', total: 50, oficial: true }, { nombre: 'C', total: 70, oficial: true }])
    expect(c.map((g) => [g.nombre, g.posicion])).toEqual([['C', 1], ['B', 2], ['A', null]])
  })
  it('una provincia se activa con 5 gimnasios', () => {
    expect(estadoProvincia(2)).toEqual({ estado: 'en_desbloqueo', faltan: 3 })
    expect(estadoProvincia(5).estado).toBe('activa')
  })
})
