import { LayoutGroup, motion } from 'motion/react'
import type { CSSProperties } from 'react'
import type { Libro } from '../../lib/types'
import { mesAnio } from '../../lib/util'
import { Lomo, Portada, medidas } from '../Lomo'
import { Decoracion, HITOS } from '../Decoraciones'
import { LuzEstante } from './Escenografia'

/* Medidas de la estantería en coordenadas de la escena */
export const ESTANTE = { x: 120, y: 14, w: 820, h: 744 }
const INTERIOR = { x: 26, y: 70, w: 768, h: 628 }
const FILAS = 4
const ALTO_FILA = INTERIOR.h / FILAS
const TABLA = 14
const MARGEN = 12
const UTIL = INTERIOR.w - MARGEN * 2

type Pieza =
  | { tipo: 'libro'; libro: Libro }
  | { tipo: 'hueco'; libro: Libro }
  | { tipo: 'deco'; id: string }

const ANCHO_PROP: Record<string, number> = { jarron: 54, portarretrato: 70 }

function anchoDe(p: Pieza): number {
  if (p.tipo === 'deco') return (HITOS.find((h) => h.id === p.id)?.ancho ?? ANCHO_PROP[p.id] ?? 40) + 16
  const { ancho } = medidas(p.libro)
  if (p.tipo === 'hueco') return Math.max(ancho, 78) + 4
  if (p.libro.formato === 'ebook') return 66 + 18
  if (p.libro.formato === 'audiolibro') return 60 + 8
  return ancho + 1
}

interface Props {
  libros: Libro[]
  totalLeidos: number
  coincide: (l: Libro) => boolean
  dependencia: string
  abrir: (id: string) => void
}

export function Estante({ libros, totalLeidos, coincide, dependencia, abrir }: Props) {
  const piezas: Pieza[] = []
  if (totalLeidos >= 1) piezas.push({ tipo: 'deco', id: 'sujetalibros' })
  libros.forEach((l, i) => {
    piezas.push(l.prestadoA ? { tipo: 'hueco', libro: l } : { tipo: 'libro', libro: l })
    if (i === 17 && totalLeidos >= 35) piezas.push({ tipo: 'deco', id: 'reloj' })
  })

  // Si no caben, los libros se encogen un poco antes de desbordar
  const total = piezas.reduce((s, p) => s + anchoDe(p), 0)
  const capacidad = UTIL * FILAS * 0.96
  const escala = Math.max(0.42, Math.min(0.74, capacidad / Math.max(total, 1)))

  // Se reparten en todas las repisas, como en un mueble de verdad, en vez de llenar solo la primera
  const porFila = Math.max(5, Math.ceil(piezas.length / FILAS))
  const filas: Pieza[][] = Array.from({ length: FILAS }, () => [])
  const usados = Array(FILAS).fill(0)
  let fila = 0
  let sobran = 0
  for (const p of piezas) {
    const w = anchoDe(p) * escala
    if ((usados[fila] + w > UTIL || filas[fila].length >= porFila) && fila < FILAS - 1) fila++
    if (usados[fila] + w > UTIL) {
      sobran++
      continue
    }
    filas[fila].push(p)
    usados[fila] += w
  }
  // Objetos que llenan el espacio que sobra en algunas repisas
  const props: [number, string][] = [[1, 'jarron'], [3, 'portarretrato']]
  for (const [i, id] of props) {
    const prop: Pieza = { tipo: 'deco', id }
    if (usados[i] + anchoDe(prop) * escala < UTIL - 40) {
      filas[i].push(prop)
      usados[i] += anchoDe(prop) * escala
    }
  }

  return (
    <div className="estante" style={{ left: ESTANTE.x, top: ESTANTE.y, width: ESTANTE.w, height: ESTANTE.h }}>
      <div className="estante-corona" />
      <div className="estante-fondo" style={{ left: INTERIOR.x, top: INTERIOR.y, width: INTERIOR.w, height: INTERIOR.h }} />
      <div className="estante-luz"><LuzEstante /></div>
      <LayoutGroup>
        {filas.map((piezasFila, i) => {
          const derecha = false
          const llena = piezasFila.reduce((t, p) => t + anchoDe(p) * escala, 0) > UTIL * 0.85
          // índice del libro que se recuesta: el último en filas a la izquierda, el primero en las de la derecha
          const libros = piezasFila.map((p, j) => (p.tipo === 'libro' && p.libro.formato === 'fisico' ? j : -1)).filter((j) => j >= 0)
          const recostado = llena || libros.length < 3 ? -1 : derecha ? libros[0] : libros[libros.length - 1]
          return (
          <div
            key={i}
            className={`estante-fila ${derecha ? 'a-la-derecha' : ''}`}
            style={{ left: INTERIOR.x + MARGEN, top: INTERIOR.y + i * ALTO_FILA, width: UTIL, height: ALTO_FILA - TABLA }}
          >
            {piezasFila.map((p, j) => {
              const clave = p.tipo === 'deco' ? `deco-${p.id}` : p.libro.id
              const apagado = p.tipo !== 'deco' && !coincide(p.libro)
              return (
                <motion.div
                  key={clave}
                  layoutId={clave}
                  layoutDependency={dependencia}
                  transition={{ type: 'spring', stiffness: 220, damping: 28 }}
                  className={`pieza-estante ${apagado ? 'apagado' : ''}`}
                >
                  <div style={{ zoom: escala } as CSSProperties} className={j === recostado ? (derecha ? 'inclinado-der' : 'inclinado-izq') : undefined}>
                    {p.tipo === 'libro' && <EnRepisa libro={p.libro} onClick={() => abrir(p.libro.id)} />}
                    {p.tipo === 'hueco' && <Hueco libro={p.libro} onClick={() => abrir(p.libro.id)} />}
                    {p.tipo === 'deco' && (
                      <div className="deco" title={HITOS.find((h) => h.id === p.id)?.nombre ?? ''}>
                        <Decoracion id={p.id} />
                      </div>
                    )}
                  </div>
                </motion.div>
              )
            })}
          </div>
          )
        })}
      </LayoutGroup>
      {Array.from({ length: FILAS }, (_, i) => (
        <div key={i} className="estante-tabla" style={{ left: INTERIOR.x, top: INTERIOR.y + (i + 1) * ALTO_FILA - TABLA, width: INTERIOR.w, height: TABLA }} />
      ))}
      <div className="estante-zocalo" />
      {libros.length === 0 && (
        <p className="estante-vacio">Los libros que terminas van aquí. El primero estrena la repisa.</p>
      )}
      {sobran > 0 && <p className="estante-sobran">y {sobran} más que ya no caben</p>}
    </div>
  )
}

function EnRepisa({ libro, onClick }: { libro: Libro; onClick: () => void }) {
  if (libro.formato === 'ebook')
    return (
      <button className="tableta interactivo" onClick={onClick} aria-label={`${libro.titulo} (ebook)`} title={`${libro.titulo} (ebook)`}>
        <span className="tableta-pantalla"><Portada libro={libro} /></span>
      </button>
    )
  if (libro.formato === 'audiolibro')
    return (
      <button
        className="casete interactivo"
        onClick={onClick}
        aria-label={`${libro.titulo} (audiolibro)`}
        title={`${libro.titulo} (audiolibro)`}
        style={{ '--c': libro.lomo.color, '--ct': libro.lomo.colorTexto } as CSSProperties}
      >
        <span className="casete-etiqueta">{libro.titulo}</span>
        <span className="casete-ventana"><i /><i /></span>
      </button>
    )
  return <Lomo libro={libro} onClick={onClick} className="interactivo" />
}

function Hueco({ libro, onClick }: { libro: Libro; onClick: () => void }) {
  const { ancho, alto } = medidas(libro)
  return (
    <button className="hueco interactivo" style={{ width: Math.max(ancho, 78), height: alto }} onClick={onClick} aria-label={`${libro.titulo}, prestado a ${libro.prestadoA}`}>
      <span className="hueco-nota">
        <b>{libro.titulo}</b>
        Prestado a {libro.prestadoA}
        {libro.prestadoDesde && <>, desde {mesAnio(libro.prestadoDesde)}</>}
      </span>
    </button>
  )
}
