/**
 * Búsqueda de libros en Google Books (mejor cobertura de ediciones en español)
 * y Open Library (portadas grandes y gratis, sin clave). Se consultan las dos
 * en paralelo y se combinan por ISBN.
 */

export interface Resultado {
  clave: string
  isbn?: string
  titulo: string
  subtitulo?: string
  autores: string[]
  editorial?: string
  anio?: number
  paginas?: number
  generos: string[]
  idioma?: string
  descripcion?: string
  portadaUrl?: string
  fuente: 'google' | 'openlibrary'
}

const GOOGLE_KEY = import.meta.env.VITE_GOOGLE_BOOKS_KEY as string | undefined

const GENEROS_ES: Record<string, string> = {
  fiction: 'Novela', 'literary fiction': 'Novela', poetry: 'Poesía', 'literary criticism': 'Ensayo',
  'science fiction': 'Ciencia ficción', fantasy: 'Fantasía', mystery: 'Misterio', 'detective and mystery stories': 'Misterio',
  thriller: 'Thriller', thrillers: 'Thriller', romance: 'Romance', 'love stories': 'Romance', horror: 'Terror',
  'historical fiction': 'Histórica', history: 'Histórica', 'biography & autobiography': 'Biografía', biography: 'Biografía',
  science: 'Divulgación', philosophy: 'Filosofía', 'juvenile fiction': 'Juvenil', 'young adult fiction': 'Juvenil',
  'comics & graphic novels': 'Cómic', 'self-help': 'Autoayuda', computers: 'Tecnología', technology: 'Tecnología',
  'business & economics': 'Negocios', 'short stories': 'Cuento', classics: 'Clásico', drama: 'Teatro',
  ficción: 'Novela', novela: 'Novela', poesía: 'Poesía', ensayo: 'Ensayo'
}

export function traducirGeneros(entrada: string[] = []): string[] {
  const salida = new Set<string>()
  for (const g of entrada) {
    for (const parte of g.split(/\s*\/\s*|\s*,\s*/)) {
      const t = GENEROS_ES[parte.trim().toLowerCase()]
      if (t) salida.add(t)
    }
  }
  return [...salida].slice(0, 4)
}

export function limpiarIsbn(texto: string): string {
  return texto.replace(/[^0-9Xx]/g, '').toUpperCase()
}

export function esIsbn(texto: string): boolean {
  const t = limpiarIsbn(texto)
  if (t.length === 13 && /^97[89]\d{10}$/.test(t)) {
    const suma = t.slice(0, 12).split('').reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0)
    return (10 - (suma % 10)) % 10 === Number(t[12])
  }
  if (t.length === 10) {
    const suma = t.split('').reduce((s, d, i) => s + (d === 'X' ? 10 : Number(d)) * (10 - i), 0)
    return suma % 11 === 0
  }
  return false
}

function portadaGoogle(links?: Record<string, string>): string | undefined {
  const url = links?.extraLarge || links?.large || links?.medium || links?.thumbnail || links?.smallThumbnail
  if (!url) return undefined
  return url.replace('http://', 'https://').replace('&edge=curl', '').replace(/zoom=\d/, 'zoom=1')
}

async function buscarGoogle(q: string, idioma?: string): Promise<Resultado[]> {
  const p = new URLSearchParams({ q, maxResults: '20', printType: 'books' })
  if (idioma) p.set('langRestrict', idioma)
  if (GOOGLE_KEY) p.set('key', GOOGLE_KEY)
  const r = await fetch(`https://www.googleapis.com/books/v1/volumes?${p}`)
  if (!r.ok) return []
  const json = await r.json()
  return (json.items ?? []).map((it: any): Resultado => {
    const v = it.volumeInfo ?? {}
    const ids: { type: string; identifier: string }[] = v.industryIdentifiers ?? []
    const isbn = ids.find((i) => i.type === 'ISBN_13')?.identifier ?? ids.find((i) => i.type === 'ISBN_10')?.identifier
    return {
      clave: `g-${it.id}`,
      isbn,
      titulo: v.title ?? 'Sin título',
      subtitulo: v.subtitle,
      autores: v.authors ?? [],
      editorial: v.publisher,
      anio: v.publishedDate ? Number(String(v.publishedDate).slice(0, 4)) : undefined,
      paginas: v.pageCount || undefined,
      generos: traducirGeneros(v.categories),
      idioma: v.language,
      descripcion: v.description,
      portadaUrl: portadaGoogle(v.imageLinks),
      fuente: 'google'
    }
  })
}

async function buscarOpenLibrary(q: string, porIsbn = false): Promise<Resultado[]> {
  const campos = 'key,title,subtitle,author_name,first_publish_year,number_of_pages_median,isbn,cover_i,subject,language,publisher'
  const p = new URLSearchParams({ fields: campos, limit: '20' })
  p.set(porIsbn ? 'isbn' : 'q', q)
  const r = await fetch(`https://openlibrary.org/search.json?${p}`)
  if (!r.ok) return []
  const json = await r.json()
  return (json.docs ?? []).map((d: any): Resultado => {
    const isbn: string | undefined = porIsbn ? q : (d.isbn ?? []).find((i: string) => i.length === 13) ?? d.isbn?.[0]
    return {
      clave: `o-${d.key}`,
      isbn,
      titulo: d.title,
      subtitulo: d.subtitle,
      autores: d.author_name ?? [],
      editorial: d.publisher?.[0],
      anio: d.first_publish_year,
      paginas: d.number_of_pages_median,
      generos: traducirGeneros(d.subject?.slice(0, 15)),
      idioma: d.language?.includes('spa') ? 'es' : d.language?.[0],
      portadaUrl: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false` : undefined,
      fuente: 'openlibrary'
    }
  })
}

function combinar(google: Resultado[], ol: Resultado[]): Resultado[] {
  const porIsbn = new Map<string, Resultado>()
  for (const o of ol) if (o.isbn) porIsbn.set(o.isbn, o)
  const salida = google.map((g) => {
    const o = g.isbn ? porIsbn.get(g.isbn) : undefined
    if (!o) return g
    porIsbn.delete(g.isbn!)
    return {
      ...g,
      // Open Library suele tener la portada en más resolución
      portadaUrl: o.portadaUrl ?? g.portadaUrl,
      paginas: g.paginas ?? o.paginas,
      generos: g.generos.length ? g.generos : o.generos
    }
  })
  const vistos = new Set(salida.map((s) => s.titulo.toLowerCase() + s.autores[0]))
  for (const o of ol) {
    const k = o.titulo.toLowerCase() + o.autores[0]
    if (!vistos.has(k)) {
      vistos.add(k)
      salida.push(o)
    }
  }
  return salida
}

export async function buscarPorIsbn(isbn: string): Promise<Resultado | null> {
  const limpio = limpiarIsbn(isbn)
  const [g, o] = await Promise.allSettled([buscarGoogle(`isbn:${limpio}`), buscarOpenLibrary(limpio, true)])
  const lista = combinar(g.status === 'fulfilled' ? g.value : [], o.status === 'fulfilled' ? o.value : [])
  const r = lista[0]
  if (!r) return null
  return {
    ...r,
    isbn: limpio,
    portadaUrl: r.portadaUrl ?? `https://covers.openlibrary.org/b/isbn/${limpio}-L.jpg?default=false`
  }
}

export async function buscarTexto(q: string): Promise<Resultado[]> {
  if (esIsbn(q)) {
    const r = await buscarPorIsbn(q)
    return r ? [r] : []
  }
  // Primero en español; si hay pocos resultados, se completa sin filtro de idioma
  const [g, o] = await Promise.allSettled([buscarGoogle(q, 'es'), buscarOpenLibrary(q)])
  let google = g.status === 'fulfilled' ? g.value : []
  if (google.length < 5) {
    const extra = await buscarGoogle(q).catch(() => [])
    const ids = new Set(google.map((x) => x.clave))
    google = [...google, ...extra.filter((x) => !ids.has(x.clave))]
  }
  return combinar(google, o.status === 'fulfilled' ? o.value : []).slice(0, 24)
}
