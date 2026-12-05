import type { Formato, Libro } from './types'
import { apellido, normalizar } from './util'

export type Orden = 'color' | 'autor' | 'fecha' | 'calificacion' | 'titulo' | 'tamano'

export const ORDENES: { id: Orden; nombre: string }[] = [
  { id: 'fecha', nombre: 'Leídos hace poco' },
  { id: 'color', nombre: 'Color' },
  { id: 'autor', nombre: 'Autor' },
  { id: 'calificacion', nombre: 'Calificación' },
  { id: 'titulo', nombre: 'Título' },
  { id: 'tamano', nombre: 'Grosor' }
]

/** Tono del color para ordenar como arcoíris; los grises van al final */
function tono(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const d = max - min
  if (d < 0.08) return 400 + (1 - max) * 100
  let h = 0
  if (max === r) h = ((g - b) / d) % 6
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return (h * 60 + 360) % 360
}

export function ordenar(libros: Libro[], orden: Orden): Libro[] {
  const c = [...libros]
  switch (orden) {
    case 'color': return c.sort((a, b) => tono(a.lomo.color) - tono(b.lomo.color))
    case 'autor': return c.sort((a, b) => apellido(a.autores[0]).localeCompare(apellido(b.autores[0]), 'es'))
    case 'fecha': return c.sort((a, b) => (b.fin ?? b.actualizado).localeCompare(a.fin ?? a.actualizado))
    case 'calificacion': return c.sort((a, b) => (b.calificacion ?? 0) - (a.calificacion ?? 0))
    case 'titulo': return c.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'))
    case 'tamano': return c.sort((a, b) => (b.paginas ?? 0) - (a.paginas ?? 0))
  }
}

export interface Filtro {
  texto: string
  genero: string
  formato: Formato | ''
}

export const SIN_FILTRO: Filtro = { texto: '', genero: '', formato: '' }

export function pasa(l: Libro, f: Filtro) {
  if (f.genero && !l.generos.includes(f.genero)) return false
  if (f.formato && l.formato !== f.formato) return false
  if (f.texto) {
    const q = normalizar(f.texto)
    const heno = normalizar([l.titulo, l.subtitulo, ...l.autores, ...l.generos, l.isbn].filter(Boolean).join(' '))
    if (!heno.includes(q)) return false
  }
  return true
}
