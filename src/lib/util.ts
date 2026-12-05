export const uid = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`)

export const hoyISO = () => new Date().toISOString().slice(0, 10)

/** Hash estable de un texto, para variaciones visuales que no cambian entre visitas. */
export function hash(texto: string): number {
  let h = 2166136261
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export function fechaLarga(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso)
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`
}

export function mesAnio(iso?: string | null): string {
  if (!iso) return ''
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso)
  return `${MESES[d.getMonth()]} de ${d.getFullYear()}`
}

export function diasDesde(iso?: string | null): number {
  if (!iso) return 0
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000))
}

/** "3 días", "5 semanas", "8 meses", "1 año y 2 meses" */
export function tiempoHumano(dias: number): string {
  if (dias < 1) return 'hoy'
  if (dias < 14) return `${dias} ${dias === 1 ? 'día' : 'días'}`
  if (dias < 60) return `${Math.round(dias / 7)} semanas`
  const meses = Math.round(dias / 30.4)
  if (meses < 12) return `${meses} meses`
  const anios = Math.floor(meses / 12)
  const resto = meses % 12
  const a = `${anios} ${anios === 1 ? 'año' : 'años'}`
  return resto ? `${a} y ${resto} ${resto === 1 ? 'mes' : 'meses'}` : a
}

export function autoresTexto(autores: string[]): string {
  if (!autores.length) return 'Autor desconocido'
  if (autores.length === 1) return autores[0]
  return `${autores.slice(0, -1).join(', ')} y ${autores[autores.length - 1]}`
}

/** Apellido para ordenar: "Gabriel García Márquez" ordena por "García Márquez" lo mejor posible */
export function apellido(autor?: string): string {
  if (!autor) return 'zzz'
  const partes = autor.trim().split(/\s+/)
  return (partes.length > 2 ? partes.slice(-2) : partes.slice(-1)).join(' ').toLocaleLowerCase('es')
}

export function normalizar(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('es')
}
