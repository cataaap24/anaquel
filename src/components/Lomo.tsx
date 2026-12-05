import { useState, type CSSProperties } from 'react'
import type { Libro } from '../lib/types'
import { clamp, hash } from '../lib/util'

const ultimoNombre = (autor: string) => {
  const p = autor.trim().split(/\s+/)
  return p.length > 2 && p[p.length - 2].length > 2 ? p[p.length - 2] : p[p.length - 1]
}

export function medidas(libro: Pick<Libro, 'titulo' | 'paginas'>) {
  const h = hash(libro.titulo)
  const paginas = libro.paginas ?? 260
  const alto = 146 + (h % 6) * 8 + (paginas > 650 ? 10 : 0)
  const ancho = Math.round(clamp(12 + paginas / 20, 18, 56))
  return { alto, ancho }
}

const FUENTES: Record<string, string> = {
  serif: "'Literata Variable', Georgia, serif",
  clasica: "'Cormorant Garamond', Georgia, serif",
  sans: "'Schibsted Grotesk', system-ui, sans-serif",
  mano: "'Caveat', cursive"
}

interface Props {
  libro: Libro
  horizontal?: boolean
  escala?: number
  polvo?: number
  onClick?: () => void
  etiqueta?: string
  className?: string
  style?: CSSProperties
}

/** El lomo de un libro: color de la portada, grosor según páginas, textura del material. */
export function Lomo({ libro, horizontal, escala = 1, polvo = 0, onClick, etiqueta, className = '', style }: Props) {
  const { alto, ancho } = medidas(libro)
  const L = libro.lomo
  const conFoto = L.modo === 'foto' && L.fotoUrl
  const largo = Math.round(alto * escala)
  const grueso = Math.round(ancho * escala)
  const fuente = L.modo === 'auto' ? 'var(--f-lomo)' : FUENTES[L.fuente] ?? FUENTES.serif
  // La letra se achica si el título no cabe a lo largo del lomo
  const espacio = (horizontal ? largo - 60 : largo - (grueso >= 22 ? 70 : 34))
  const tamTitulo = clamp(Math.min(grueso * 0.42, espacio / Math.max(libro.titulo.length * 0.56, 1)), 9, 17)
  const conBandas = L.textura === 'cuero' || L.fuente === 'clasica'
  const desgaste = clamp(libro.relecturas * 0.22, 0, 0.7)

  const vars = {
    '--c': L.color,
    '--ct': L.colorTexto,
    '--largo': `${largo}px`,
    '--grueso': `${grueso}px`,
    '--fuente': fuente,
    '--tam': `${tamTitulo}px`,
    '--polvo': polvo,
    '--desgaste': desgaste,
    ...(conFoto ? { backgroundImage: `url("${L.fotoUrl}")` } : {}),
    ...style
  } as CSSProperties

  const texto = !conFoto && (
    <>
      <span className="lomo-titulo">{libro.titulo}</span>
      {grueso >= 22 && libro.autores[0] && <span className="lomo-autor">{ultimoNombre(libro.autores[0])}</span>}
    </>
  )

  const contenido = (
    <>
      {polvo > 0 && <span className="lomo-polvo" aria-hidden="true" />}
      {texto}
    </>
  )

  const clases = [
    'lomo',
    horizontal ? 'lomo-h' : 'lomo-v',
    `tex-${L.textura}`,
    conFoto ? 'lomo-foto' : '',
    conBandas ? 'lomo-bandas' : '',
    L.fuente === 'clasica' && L.modo !== 'auto' ? 'lomo-versalitas' : '',
    className
  ].join(' ')

  const nombre = etiqueta ?? `${libro.titulo}${libro.autores[0] ? `, de ${libro.autores[0]}` : ''}`

  if (!onClick) return <div className={clases} style={vars} aria-label={nombre}>{contenido}</div>
  return (
    <button type="button" className={clases} style={vars} onClick={onClick} aria-label={nombre} title={nombre}>
      {contenido}
    </button>
  )
}

/** Portada real si existe; si no, una portada tipográfica con el color del lomo. */
export function Portada({ libro, className = '' }: { libro: Libro; className?: string }) {
  const [rota, setRota] = useState(false)
  if (libro.portadaUrl && !rota) {
    return (
      <img
        className={`portada ${className}`}
        src={libro.portadaUrl}
        alt={`Portada de ${libro.titulo}`}
        loading="lazy"
        onError={() => setRota(true)}
        onLoad={(e) => {
          // Open Library responde con una imagen de 1x1 cuando no tiene la portada
          if ((e.currentTarget as HTMLImageElement).naturalWidth < 10) setRota(true)
        }}
      />
    )
  }
  return (
    <div
      className={`portada portada-generada ${className}`}
      style={{ '--c': libro.lomo.color, '--ct': libro.lomo.colorTexto } as CSSProperties}
      role="img"
      aria-label={`Portada de ${libro.titulo}`}
    >
      <span className="pg-titulo">{libro.titulo}</span>
      <span className="pg-autor">{libro.autores[0] ?? ''}</span>
    </div>
  )
}
