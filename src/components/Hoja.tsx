import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import { Icono } from './Icono'

/** Ventana modal: se cierra con Escape, con la X o tocando fuera. */
export function Hoja({ titulo, onCerrar, children, ancha, clase = '' }: {
  titulo: string
  onCerrar: () => void
  children: ReactNode
  ancha?: boolean
  clase?: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar()
      if (e.key === 'Tab' && ref.current) {
        const enfocables = ref.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, textarea, [href], [tabindex]:not([tabindex="-1"])')
        const primero = enfocables[0]
        const ultimo = enfocables[enfocables.length - 1]
        if (e.shiftKey && document.activeElement === primero) {
          e.preventDefault()
          ultimo?.focus()
        } else if (!e.shiftKey && document.activeElement === ultimo) {
          e.preventDefault()
          primero?.focus()
        }
      }
    }
    document.addEventListener('keydown', tecla)
    document.body.style.overflow = 'hidden'
    ref.current?.focus()
    return () => {
      document.removeEventListener('keydown', tecla)
      document.body.style.overflow = ''
      previo?.focus?.()
    }
  }, [onCerrar])

  return createPortal(
    <motion.div
      className="velo"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}
    >
      <motion.div
        ref={ref}
        className={`hoja ${ancha ? 'hoja-ancha' : ''} ${clase}`}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        initial={{ y: 30, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      >
        <div className="hoja-cabeza">
          <h2>{titulo}</h2>
          <button className="btn btn-icono btn-texto" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" />
          </button>
        </div>
        <div className="hoja-cuerpo">{children}</div>
      </motion.div>
    </motion.div>,
    document.body
  )
}
