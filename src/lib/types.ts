export type Estado = 'leido' | 'leyendo' | 'pendiente' | 'abandonado' | 'deseado'
export type Formato = 'fisico' | 'ebook' | 'audiolibro'
export type ModoLomo = 'auto' | 'foto' | 'personalizado'
export type Textura = 'lisa' | 'tela' | 'cuero' | 'papel'
export type FuenteLomo = 'serif' | 'clasica' | 'sans' | 'mano'
export type ColorNota = 'amarillo' | 'rosa' | 'verde' | 'azul'
export type Tema = 'nocturno' | 'clasica' | 'nordica' | 'cuaderno' | 'rosa'

export interface Lomo {
  modo: ModoLomo
  color: string
  colorTexto: string
  textura: Textura
  fuente: FuenteLomo
  /** Ruta en Supabase Storage o data URL en modo local */
  fotoRuta?: string | null
  /** URL lista para mostrar (firmada o data URL). No se guarda. */
  fotoUrl?: string | null
}

export interface Libro {
  id: string
  isbn?: string | null
  titulo: string
  subtitulo?: string | null
  autores: string[]
  editorial?: string | null
  anio?: number | null
  paginas?: number | null
  generos: string[]
  idioma?: string | null
  descripcion?: string | null
  portadaUrl?: string | null
  formato: Formato
  estado: Estado
  calificacion?: number | null
  resena?: string | null
  inicio?: string | null
  fin?: string | null
  paginaActual?: number | null
  progreso: number
  prestadoA?: string | null
  prestadoDesde?: string | null
  relecturas: number
  lomo: Lomo
  desempolvado?: string | null
  creado: string
  actualizado: string
}

export interface Nota {
  id: string
  libroId: string
  tipo: 'nota' | 'cita'
  texto: string
  pagina?: number | null
  color: ColorNota
  creado: string
}

export const ESTADOS: { id: Estado; nombre: string; donde: string }[] = [
  { id: 'leido', nombre: 'Leído', donde: 'En la estantería' },
  { id: 'leyendo', nombre: 'Leyendo', donde: 'Abierto en el atril' },
  { id: 'pendiente', nombre: 'Pendiente', donde: 'En la pila del suelo' },
  { id: 'abandonado', nombre: 'Abandonado', donde: 'En la caja' },
  { id: 'deseado', nombre: 'Lo quiero', donde: 'En el tablero de deseos' }
]

export const FORMATOS: { id: Formato; nombre: string }[] = [
  { id: 'fisico', nombre: 'Físico' },
  { id: 'ebook', nombre: 'Ebook' },
  { id: 'audiolibro', nombre: 'Audiolibro' }
]

export const GENEROS_SUGERIDOS = [
  'Novela', 'Cuento', 'Poesía', 'Ensayo', 'Ciencia ficción', 'Fantasía', 'Misterio', 'Thriller',
  'Romance', 'Terror', 'Histórica', 'Biografía', 'Divulgación', 'Filosofía', 'Clásico',
  'Literatura latinoamericana', 'Juvenil', 'Cómic', 'Autoayuda', 'Tecnología', 'Negocios'
]
