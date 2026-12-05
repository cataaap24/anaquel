import type { Estado, Formato, Libro } from './types'
import { colorPorTitulo, textoPara } from './color'
import { uid } from './util'

export function nuevoLibro(datos: Partial<Libro> & { titulo: string }): Libro {
  const ahora = new Date().toISOString()
  const color = datos.lomo?.color ?? colorPorTitulo(datos.titulo)
  return {
    id: uid(),
    autores: [],
    generos: [],
    formato: 'fisico' as Formato,
    estado: 'pendiente' as Estado,
    progreso: 0,
    relecturas: 0,
    creado: ahora,
    actualizado: ahora,
    ...datos,
    lomo: {
      modo: 'auto',
      textura: 'tela',
      fuente: 'serif',
      color,
      colorTexto: textoPara(color),
      ...datos.lomo
    }
  }
}
