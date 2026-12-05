import { AnimatePresence, motion } from 'motion/react'
import type { CSSProperties } from 'react'
import type { Libro } from '../../lib/types'
import { clamp, diasDesde, tiempoHumano } from '../../lib/util'
import { Lomo, Portada } from '../Lomo'

/* ---------- El libro abierto sobre la mesita ---------- */

export function LibroEnMesa({ libros, abrir }: { libros: Libro[]; abrir: (id: string) => void }) {
  const [principal, ...otros] = [...libros].sort((a, b) => b.actualizado.localeCompare(a.actualizado))
  if (!principal) return null
  return (
    <div className="libro-mesa-zona">
      <div className="libro-mesa-debajo">
        {otros.slice(0, 3).map((l) => (
          <Lomo key={l.id} libro={l} horizontal escala={0.42} onClick={() => abrir(l.id)} className="interactivo" />
        ))}
      </div>
      <button className="libro-mesa interactivo" onClick={() => abrir(principal.id)} aria-label={`Estás leyendo ${principal.titulo}, ${principal.progreso}%`}>
        <span className="lm-pag lm-izq"><span>{principal.titulo}</span></span>
        <span className="lm-pag lm-der"><span>{principal.paginaActual ?? `${principal.progreso}%`}</span></span>
        <span className="lm-cinta" style={{ height: 8 + principal.progreso * 0.32 }} />
      </button>
    </div>
  )
}

/* ---------- Pila de pendientes en el piso ---------- */

export function polvoDe(l: Libro) {
  const dias = diasDesde(l.desempolvado ?? l.creado)
  return { dias, nivel: clamp((dias - 30) / 330, 0, 1) }
}

export function Pila({ libros, abrir }: { libros: Libro[]; abrir: (id: string) => void }) {
  const orden = [...libros].sort((a, b) => a.creado.localeCompare(b.creado)).slice(-13)
  return (
    <div className="pila-piso">
      <AnimatePresence initial={false}>
        {orden.map((l, i) => {
          const { dias, nivel } = polvoDe(l)
          return (
            <motion.div
              key={l.id}
              className="pila-item"
              initial={{ y: -60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ x: 60, opacity: 0 }}
              style={{ rotate: ((l.titulo.length * 7) % 7) - 3, x: ((l.titulo.length * 13) % 22) - 11, zIndex: i }}
            >
              <Lomo libro={l} horizontal escala={0.64} polvo={nivel} onClick={() => abrir(l.id)} className="interactivo" etiqueta={`${l.titulo}. Lleva ${tiempoHumano(dias)} esperando`} />
              {nivel > 0.3 && <span className="pila-polvo">lleva {tiempoHumano(dias)} esperando</span>}
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

/* ---------- Caja de abandonados ---------- */

export function Caja({ libros, abrir }: { libros: Libro[]; abrir: (id: string) => void }) {
  return (
    <div className="caja-piso">
      <div className="caja-libros">
        {libros.slice(0, 7).map((l, i) => (
          <div key={l.id} className="caja-lib" style={{ rotate: `${(i % 2 ? 1 : -1) * (5 + (i % 3) * 4)}deg` }}>
            <Lomo libro={l} escala={0.55} onClick={() => abrir(l.id)} className="interactivo" />
          </div>
        ))}
      </div>
      <div className="caja-solapa-izq" />
      <div className="caja-solapa-der" />
      <div className="caja-cara">
        <span>{libros.length ? `${libros.length} sin terminar` : 'abandonados'}</span>
      </div>
    </div>
  )
}

/* ---------- Tablero de corcho con los deseos ---------- */

export function Corcho({ libros, abrir }: { libros: Libro[]; abrir: (id: string) => void }) {
  return (
    <div className="corcho-pared">
      {libros.length === 0 && <p className="corcho-nada">Aquí clavas los libros que quieres conseguir</p>}
      {libros.slice(0, 9).map((l, i) => (
        <button
          key={l.id}
          className="deseo-ficha interactivo"
          onClick={() => abrir(l.id)}
          style={{ '--giro': `${((l.titulo.length * 5) % 9) - 4}deg`, zIndex: i } as CSSProperties}
          aria-label={`Lo quieres: ${l.titulo}`}
        >
          <span className="deseo-chinche" aria-hidden="true" />
          <Portada libro={l} className="deseo-mini" />
          <span className="deseo-nombre">{l.titulo}</span>
        </button>
      ))}
    </div>
  )
}
