import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { get, set } from 'idb-keyval'
import type { Libro, Nota } from './types'

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = URL && KEY ? createClient(URL, KEY) : null

/** Lo que la app necesita del almacenamiento, sin importar dónde viven los datos. */
export interface Repo {
  tipo: 'local' | 'nube'
  listarLibros(): Promise<Libro[]>
  guardarLibro(libro: Libro): Promise<void>
  borrarLibro(id: string): Promise<void>
  listarNotas(): Promise<Nota[]>
  guardarNota(nota: Nota): Promise<void>
  borrarNota(id: string): Promise<void>
  /** Sube la foto del lomo y devuelve { ruta, url } */
  subirFotoLomo(libroId: string, foto: Blob): Promise<{ ruta: string; url: string }>
}

/* ---------- Modo local: IndexedDB en este navegador ---------- */

const blobADataUrl = (b: Blob) =>
  new Promise<string>((ok, mal) => {
    const r = new FileReader()
    r.onload = () => ok(r.result as string)
    r.onerror = mal
    r.readAsDataURL(b)
  })

export const repoLocal: Repo = {
  tipo: 'local',
  async listarLibros() {
    const libros = ((await get('libros')) as Libro[] | undefined) ?? []
    return libros.map((l) => ({ ...l, lomo: { ...l.lomo, fotoUrl: l.lomo.fotoRuta ?? null } }))
  },
  async guardarLibro(libro) {
    const libros = ((await get('libros')) as Libro[] | undefined) ?? []
    const { fotoUrl: _omitir, ...lomo } = libro.lomo
    const limpio = { ...libro, lomo }
    const i = libros.findIndex((l) => l.id === libro.id)
    if (i >= 0) libros[i] = limpio
    else libros.push(limpio)
    await set('libros', libros)
  },
  async borrarLibro(id) {
    const libros = ((await get('libros')) as Libro[] | undefined) ?? []
    await set('libros', libros.filter((l) => l.id !== id))
    const notas = ((await get('notas')) as Nota[] | undefined) ?? []
    await set('notas', notas.filter((n) => n.libroId !== id))
  },
  async listarNotas() {
    return ((await get('notas')) as Nota[] | undefined) ?? []
  },
  async guardarNota(nota) {
    const notas = ((await get('notas')) as Nota[] | undefined) ?? []
    const i = notas.findIndex((n) => n.id === nota.id)
    if (i >= 0) notas[i] = nota
    else notas.push(nota)
    await set('notas', notas)
  },
  async borrarNota(id) {
    const notas = ((await get('notas')) as Nota[] | undefined) ?? []
    await set('notas', notas.filter((n) => n.id !== id))
  },
  async subirFotoLomo(_libroId, foto) {
    const url = await blobADataUrl(foto)
    return { ruta: url, url }
  }
}

/* ---------- Modo demo: en memoria, para la vista previa ---------- */

export function repoMemoria(): Repo {
  let libros: Libro[] = []
  let notas: Nota[] = []
  return {
    tipo: 'local',
    async listarLibros() { return libros.map((l) => ({ ...l })) },
    async guardarLibro(l) { libros = libros.some((x) => x.id === l.id) ? libros.map((x) => (x.id === l.id ? l : x)) : [...libros, l] },
    async borrarLibro(id) { libros = libros.filter((l) => l.id !== id); notas = notas.filter((n) => n.libroId !== id) },
    async listarNotas() { return [...notas] },
    async guardarNota(n) { notas = notas.some((x) => x.id === n.id) ? notas.map((x) => (x.id === n.id ? n : x)) : [...notas, n] },
    async borrarNota(id) { notas = notas.filter((n) => n.id !== id) },
    async subirFotoLomo(_id, foto) { const url = await blobADataUrl(foto); return { ruta: url, url } }
  }
}

/* ---------- Modo nube: Supabase ---------- */

type FilaLibro = Record<string, any>

const aFila = (l: Libro, userId: string): FilaLibro => {
  const { fotoUrl: _omitir, ...lomo } = l.lomo
  return {
    id: l.id, user_id: userId, isbn: l.isbn ?? null, titulo: l.titulo, subtitulo: l.subtitulo ?? null,
    autores: l.autores, editorial: l.editorial ?? null, anio: l.anio ?? null, paginas: l.paginas ?? null,
    generos: l.generos, idioma: l.idioma ?? null, descripcion: l.descripcion ?? null, portada_url: l.portadaUrl ?? null,
    formato: l.formato, estado: l.estado, calificacion: l.calificacion ?? null, resena: l.resena ?? null,
    inicio: l.inicio ?? null, fin: l.fin ?? null, pagina_actual: l.paginaActual ?? null, progreso: Math.round(l.progreso),
    prestado_a: l.prestadoA ?? null, prestado_desde: l.prestadoDesde ?? null, relecturas: l.relecturas,
    lomo, desempolvado: l.desempolvado ?? null, creado: l.creado
  }
}

const deFila = (f: FilaLibro): Libro => ({
  id: f.id, isbn: f.isbn, titulo: f.titulo, subtitulo: f.subtitulo, autores: f.autores ?? [], editorial: f.editorial,
  anio: f.anio, paginas: f.paginas, generos: f.generos ?? [], idioma: f.idioma, descripcion: f.descripcion,
  portadaUrl: f.portada_url, formato: f.formato, estado: f.estado,
  calificacion: f.calificacion === null ? null : Number(f.calificacion), resena: f.resena, inicio: f.inicio, fin: f.fin,
  paginaActual: f.pagina_actual, progreso: f.progreso ?? 0, prestadoA: f.prestado_a, prestadoDesde: f.prestado_desde,
  relecturas: f.relecturas ?? 0, lomo: f.lomo, desempolvado: f.desempolvado, creado: f.creado, actualizado: f.actualizado
})

export function repoNube(sb: SupabaseClient, userId: string): Repo {
  const lanzar = (error: { message: string } | null) => {
    if (error) throw new Error(error.message)
  }
  return {
    tipo: 'nube',
    async listarLibros() {
      const { data, error } = await sb.from('libros').select('*').order('creado')
      lanzar(error)
      const libros = (data ?? []).map(deFila)
      const rutas = libros.map((l) => l.lomo?.fotoRuta).filter(Boolean) as string[]
      if (rutas.length) {
        const { data: firmadas } = await sb.storage.from('lomos').createSignedUrls(rutas, 60 * 60 * 24 * 7)
        const mapa = new Map((firmadas ?? []).map((f) => [f.path, f.signedUrl]))
        for (const l of libros) if (l.lomo.fotoRuta) l.lomo.fotoUrl = mapa.get(l.lomo.fotoRuta) ?? null
      }
      return libros
    },
    async guardarLibro(libro) {
      const { error } = await sb.from('libros').upsert(aFila(libro, userId))
      lanzar(error)
    },
    async borrarLibro(id) {
      const { error } = await sb.from('libros').delete().eq('id', id)
      lanzar(error)
      await sb.storage.from('lomos').remove([`${userId}/${id}.jpg`])
    },
    async listarNotas() {
      const { data, error } = await sb.from('notas').select('*').order('creado')
      lanzar(error)
      return (data ?? []).map((f) => ({
        id: f.id, libroId: f.libro_id, tipo: f.tipo, texto: f.texto, pagina: f.pagina, color: f.color, creado: f.creado
      }))
    },
    async guardarNota(n) {
      const { error } = await sb.from('notas').upsert({
        id: n.id, user_id: userId, libro_id: n.libroId, tipo: n.tipo, texto: n.texto, pagina: n.pagina ?? null,
        color: n.color, creado: n.creado
      })
      lanzar(error)
    },
    async borrarNota(id) {
      const { error } = await sb.from('notas').delete().eq('id', id)
      lanzar(error)
    },
    async subirFotoLomo(libroId, foto) {
      const ruta = `${userId}/${libroId}.jpg`
      const { error } = await sb.storage.from('lomos').upload(ruta, foto, { upsert: true, contentType: 'image/jpeg' })
      lanzar(error)
      const { data } = await sb.storage.from('lomos').createSignedUrl(ruta, 60 * 60 * 24 * 7)
      return { ruta, url: data?.signedUrl ?? '' }
    }
  }
}
