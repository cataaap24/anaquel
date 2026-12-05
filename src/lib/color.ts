import { hash } from './util'

/** Colores de encuadernación: telas y cueros reales, no colores de interfaz. */
export const PALETA_LOMOS = [
  '#7a2e2e', '#9c4a2f', '#c9714f', '#d8a24a', '#e6c27a', '#5f6f3a', '#3f5c48', '#8fa98b',
  '#2f4a5f', '#3d5a8a', '#7d8fc4', '#4b3a5e', '#7b4f72', '#b07a8c', '#e3d3b8', '#2e2a28',
  '#a8452f', '#1f5a5a', '#c4a47a', '#56463a'
]

export function colorPorTitulo(titulo: string): string {
  return PALETA_LOMOS[hash(titulo) % PALETA_LOMOS.length]
}

function hexARgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbAHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

export function luminancia(hex: string): number {
  const [r, g, b] = hexARgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Texto del lomo: dorado viejo sobre colores oscuros, tinta sobre claros. */
export function textoPara(fondo: string): string {
  return luminancia(fondo) > 0.36 ? '#2a2420' : '#f1e4c4'
}

export function mezclar(hex: string, otro: string, t: number): string {
  const a = hexARgb(hex)
  const b = hexARgb(otro)
  return rgbAHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)
}

/**
 * Saca el color que más pesa en la portada (ignorando blancos y negros casi puros).
 * Si el servidor de la imagen no permite leerla (CORS), devuelve null.
 */
export async function colorDePortada(url: string): Promise<string | null> {
  try {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    await new Promise<void>((ok, mal) => {
      img.onload = () => ok()
      img.onerror = () => mal(new Error('sin imagen'))
      img.src = url
    })
    const c = document.createElement('canvas')
    const w = (c.width = 40)
    const h = (c.height = 60)
    const ctx = c.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(img, 0, 0, w, h)
    const datos = ctx.getImageData(0, 0, w, h).data
    const cubetas = new Map<number, { n: number; r: number; g: number; b: number }>()
    for (let i = 0; i < datos.length; i += 4) {
      const r = datos[i], g = datos[i + 1], b = datos[i + 2]
      const max = Math.max(r, g, b), min = Math.min(r, g, b)
      if (max > 245 && min > 235) continue
      if (max < 18) continue
      const sat = max === 0 ? 0 : (max - min) / max
      const clave = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)
      const peso = 1 + sat * 2
      const cub = cubetas.get(clave) ?? { n: 0, r: 0, g: 0, b: 0 }
      cub.n += peso; cub.r += r * peso; cub.g += g * peso; cub.b += b * peso
      cubetas.set(clave, cub)
    }
    let mejor: { n: number; r: number; g: number; b: number } | null = null
    for (const c of cubetas.values()) if (!mejor || c.n > mejor.n) mejor = c
    if (!mejor) return null
    return rgbAHex(mejor.r / mejor.n, mejor.g / mejor.n, mejor.b / mejor.n)
  } catch {
    return null
  }
}
