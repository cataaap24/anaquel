import { AnimatePresence, motion } from 'motion/react'
import { useBiblioteca, type Vista } from './lib/store'
import { Habitacion } from './components/escena/Habitacion'
import { MiAnio } from './components/MiAnio'
import { Ajustes } from './components/Ajustes'
import { AgregarLibro } from './components/AgregarLibro'
import { QueLeo } from './components/QueLeo'
import { CambiarLomo } from './components/CambiarLomo'
import { LibroAbierto } from './components/LibroAbierto'
import { Icono } from './components/Icono'

const VISTAS: { id: Vista; nombre: string; icono: string }[] = [
  { id: 'estanteria', nombre: 'Estantería', icono: 'estanteria' },
  { id: 'anio', nombre: 'Mi año', icono: 'grafica' },
  { id: 'ajustes', nombre: 'Ajustes', icono: 'ajustes' }
]

export default function App() {
  const { vista, setVista, modal, setModal, libroAbierto, avisos, cargando } = useBiblioteca()

  return (
    <>
      <header className={`cabecera ${vista === 'estanteria' ? 'cabecera-flotante' : ''}`}>
        <button className="marca" onClick={() => setVista('estanteria')} aria-label="Anaquel, ir a la estantería">
          <svg width="26" height="26" viewBox="0 0 64 64" aria-hidden="true">
            <rect x="10" y="14" width="9" height="38" rx="1.5" fill="currentColor" opacity=".55" />
            <rect x="21" y="8" width="11" height="44" rx="1.5" fill="var(--acento)" />
            <rect x="34" y="16" width="8" height="36" rx="1.5" fill="currentColor" opacity=".8" />
            <rect x="44" y="12" width="7" height="40" rx="1.5" transform="rotate(12 47 52)" fill="currentColor" opacity=".4" />
            <rect x="6" y="52" width="52" height="5" rx="1" fill="currentColor" />
          </svg>
          <span>Anaquel</span>
        </button>
        <nav className="navegacion" aria-label="Secciones">
          {VISTAS.map((v) => (
            <button key={v.id} className="nav-item" aria-current={vista === v.id ? 'page' : undefined} onClick={() => setVista(v.id)}>
              <Icono nombre={v.icono} />
              <span>{v.nombre}</span>
            </button>
          ))}
        </nav>
        <div className="cabecera-acciones">
          <button className="btn" onClick={() => setModal({ tipo: 'que-leo' })} aria-label="¿Qué leo ahora?">
            <Icono nombre="dado" />
            <span className="ocultar-movil">¿Qué leo ahora?</span>
          </button>
          <button className="btn btn-primario" onClick={() => setModal({ tipo: 'agregar' })} aria-label="Agregar libro">
            <Icono nombre="mas" />
            <span className="ocultar-movil">Agregar libro</span>
          </button>
        </div>
      </header>

      {cargando ? (
        <p className="cargando" role="status">Abriendo la biblioteca…</p>
      ) : vista === 'estanteria' ? (
        <Habitacion />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={vista} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            {vista === 'anio' && <MiAnio />}
            {vista === 'ajustes' && <Ajustes />}
          </motion.div>
        </AnimatePresence>
      )}

      <AnimatePresence>{libroAbierto && <LibroAbierto key={libroAbierto} id={libroAbierto} />}</AnimatePresence>

      <AnimatePresence>
        {modal?.tipo === 'agregar' && <AgregarLibro key="agregar" estadoInicial={modal.estado} />}
        {modal?.tipo === 'que-leo' && <QueLeo key="queleo" />}
        {modal?.tipo === 'lomo' && <CambiarLomo key="lomo" libroId={modal.libroId} />}
      </AnimatePresence>

      <div className="avisos" aria-live="polite">
        <AnimatePresence>
          {avisos.map((a) => (
            <motion.div key={a.id} className="aviso" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
              <span>{a.texto}</span>
              {a.deshacer && <button onClick={a.deshacer}>Deshacer</button>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  )
}
