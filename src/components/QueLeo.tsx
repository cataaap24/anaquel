import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import type { Formato, Libro } from '../lib/types'
import { useBiblioteca } from '../lib/store'
import { diasDesde, hoyISO, tiempoHumano, autoresTexto } from '../lib/util'
import { Hoja } from './Hoja'
import { Lomo, Portada } from './Lomo'
import { Icono } from './Icono'

type Extension = '' | 'corto' | 'medio' | 'largo'

const EXTENSIONES: { id: Extension; nombre: string; ayuda: string }[] = [
  { id: 'corto', nombre: 'Corto', ayuda: 'menos de 250 páginas' },
  { id: 'medio', nombre: 'Mediano', ayuda: '250 a 450' },
  { id: 'largo', nombre: 'Largo', ayuda: 'más de 450' }
]

const cabe = (l: Libro, e: Extension) => {
  if (!e) return true
  const p = l.paginas ?? 300
  return e === 'corto' ? p < 250 : e === 'medio' ? p >= 250 && p <= 450 : p > 450
}

export function QueLeo() {
  const { libros, setModal, actualizar, abrirLibro, avisar } = useBiblioteca()
  const reducido = useReducedMotion()
  const [generos, setGeneros] = useState<string[]>([])
  const [extension, setExtension] = useState<Extension>('')
  const [formato, setFormato] = useState<Formato | ''>('')
  const [autor, setAutor] = useState('')
  const [polvo, setPolvo] = useState(false)
  const [conDeseos, setConDeseos] = useState(false)
  const [foco, setFoco] = useState<number | null>(null)
  const [elegido, setElegido] = useState<Libro | null>(null)
  const [girando, setGirando] = useState(false)
  const timer = useRef<number>(0)
  const resultado = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (elegido) resultado.current?.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'nearest' })
  }, [elegido, reducido])
  useEffect(() => () => clearTimeout(timer.current), [])

  const base = useMemo(
    () => libros.filter((l) => l.estado === 'pendiente' || (conDeseos && l.estado === 'deseado')),
    [libros, conDeseos]
  )
  const todosGeneros = useMemo(() => [...new Set(base.flatMap((l) => l.generos))].sort((a, b) => a.localeCompare(b, 'es')), [base])
  const autores = useMemo(() => [...new Set(base.flatMap((l) => l.autores))].sort((a, b) => a.localeCompare(b, 'es')), [base])

  const candidatos = base.filter(
    (l) =>
      (!generos.length || l.generos.some((g) => generos.includes(g))) &&
      cabe(l, extension) &&
      (!formato || l.formato === formato) &&
      (!autor || l.autores.includes(autor))
  )
  const enRueda = candidatos.slice(0, 16)

  const sortear = () => {
    if (!candidatos.length) return
    clearTimeout(timer.current)
    setElegido(null)
    const pesos = candidatos.map((l) => (polvo ? 1 + diasDesde(l.desempolvado ?? l.creado) / 45 : 1))
    const total = pesos.reduce((a, b) => a + b, 0)
    let r = Math.random() * total
    let ganador = 0
    for (let i = 0; i < pesos.length; i++) {
      r -= pesos[i]
      if (r <= 0) {
        ganador = i
        break
      }
    }
    const libro = candidatos[ganador]
    const idxRueda = enRueda.findIndex((l) => l.id === libro.id)
    if (reducido || enRueda.length < 2) {
      setFoco(idxRueda)
      setElegido(libro)
      return
    }
    setGirando(true)
    // La ruleta da algunas vueltas y frena hasta caer en el elegido
    const pasos = enRueda.length * 2 + (idxRueda >= 0 ? idxRueda : 0)
    let paso = 0
    const avanzar = () => {
      setFoco(paso % enRueda.length)
      if (paso >= pasos) {
        setGirando(false)
        setElegido(libro)
        return
      }
      paso++
      const t = paso / pasos
      timer.current = window.setTimeout(avanzar, 45 + t * t * 260)
    }
    avanzar()
  }

  const empezar = (l: Libro) => {
    actualizar(l.id, { estado: 'leyendo', inicio: hoyISO(), progreso: 0 })
    avisar(`"${l.titulo}" está en el atril. Buena lectura.`)
    setModal(null)
  }

  const alternar = (g: string) => setGeneros((gs) => (gs.includes(g) ? gs.filter((x) => x !== g) : [...gs, g]))

  return (
    <Hoja titulo="¿Qué leo ahora?" onCerrar={() => setModal(null)} ancha>
      {base.length === 0 ? (
        <p className="nota-suave">
          Tu pila de pendientes está vacía. Agrega libros como pendientes, o activa los del tablero de deseos.
          <br />
          <label className="interruptor">
            <input type="checkbox" checked={conDeseos} onChange={(e) => setConDeseos(e.target.checked)} /> Incluir el tablero de deseos
          </label>
        </p>
      ) : (
        <div className="queleo">
          <div className="queleo-filtros">
            <p className="nota-suave">Déjalo totalmente al azar o dime qué te provoca. Sin filtros, cualquier pendiente puede salir.</p>

            {todosGeneros.length > 0 && (
              <fieldset>
                <legend>Me provoca leer</legend>
                <div className="chips">
                  {todosGeneros.map((g) => (
                    <button key={g} type="button" className="chip" aria-pressed={generos.includes(g)} onClick={() => alternar(g)}>{g}</button>
                  ))}
                </div>
              </fieldset>
            )}

            <fieldset>
              <legend>Algo</legend>
              <div className="chips">
                {EXTENSIONES.map((e) => (
                  <button key={e.id} type="button" className="chip" aria-pressed={extension === e.id} onClick={() => setExtension(extension === e.id ? '' : e.id)} title={e.ayuda}>
                    {e.nombre} <small>{e.ayuda}</small>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="fila-campos">
              <label className="campo">
                <span>Formato</span>
                <select value={formato} onChange={(e) => setFormato(e.target.value as Formato | '')}>
                  <option value="">Cualquiera</option>
                  <option value="fisico">Físico</option>
                  <option value="ebook">Ebook</option>
                  <option value="audiolibro">Audiolibro</option>
                </select>
              </label>
              <label className="campo">
                <span>De</span>
                <select value={autor} onChange={(e) => setAutor(e.target.value)}>
                  <option value="">Cualquier autor</option>
                  {autores.map((a) => <option key={a}>{a}</option>)}
                </select>
              </label>
            </div>

            <label className="interruptor">
              <input type="checkbox" checked={polvo} onChange={(e) => setPolvo(e.target.checked)} />
              Darle más chance a los que llevan más tiempo esperando
            </label>
            <label className="interruptor">
              <input type="checkbox" checked={conDeseos} onChange={(e) => setConDeseos(e.target.checked)} />
              Incluir los del tablero de deseos
            </label>
          </div>

          <div className="ruleta" aria-live="polite">
            <div className="ruleta-repisa">
              {enRueda.map((l, i) => (
                <motion.div
                  key={l.id}
                  className="ruleta-libro"
                  animate={{ y: foco === i ? (elegido ? -26 : -12) : 0, opacity: elegido && foco !== i ? 0.45 : 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                >
                  <Lomo libro={l} escala={0.78} />
                </motion.div>
              ))}
              {candidatos.length === 0 && <p className="nota-suave ruleta-vacia">Ningún pendiente cumple todo eso. Quita algún filtro.</p>}
            </div>
            <p className="ruleta-cuenta">
              {candidatos.length === 1 ? 'Un libro en juego' : `${candidatos.length} libros en juego`}
              {candidatos.length > enRueda.length && `, se ven ${enRueda.length}`}
            </p>
            <button className="btn btn-primario btn-sortear" disabled={!candidatos.length || girando} onClick={sortear}>
              <Icono nombre="dado" /> {elegido ? 'Otra vez' : girando ? 'Eligiendo…' : 'Elegir por mí'}
            </button>
          </div>

          {elegido && (
            <motion.div ref={resultado} className="elegido" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <Portada libro={elegido} className="elegido-portada" />
              <div>
                <p className="elegido-pre">Te toca</p>
                <h3 className="elegido-titulo">{elegido.titulo}</h3>
                <p className="elegido-autor">{autoresTexto(elegido.autores)}</p>
                <p className="nota-suave">
                  {[elegido.paginas && `${elegido.paginas} páginas`, elegido.generos.join(', '), elegido.estado === 'pendiente' && `esperando hace ${tiempoHumano(diasDesde(elegido.creado))}`]
                    .filter(Boolean)
                    .join('. ')}
                </p>
                <div className="fila-botones">
                  {elegido.estado === 'pendiente' ? (
                    <button className="btn btn-primario" onClick={() => empezar(elegido)}>Empezar a leerlo</button>
                  ) : (
                    <button className="btn btn-primario" onClick={() => { actualizar(elegido.id, { estado: 'pendiente' }); avisar('Pasó a la pila de pendientes') }}>Ya lo conseguí</button>
                  )}
                  <button className="btn" onClick={() => { setModal(null); abrirLibro(elegido.id) }}>Ver ficha</button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </Hoja>
  )
}
