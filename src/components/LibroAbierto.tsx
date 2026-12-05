import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { motion, useReducedMotion } from 'motion/react'
import type { ColorNota, Estado, Libro, Nota } from '../lib/types'
import { ESTADOS, FORMATOS } from '../lib/types'
import { useBiblioteca } from '../lib/store'
import { clamp, diasDesde, fechaLarga, hoyISO, tiempoHumano, uid, autoresTexto } from '../lib/util'
import { Portada } from './Lomo'
import { FormularioDatos } from './FormularioDatos'
import { Icono } from './Icono'

export function LibroAbierto({ id }: { id: string }) {
  const { libros, notas, abrirLibro, actualizar, borrarLibro, setModal, avisar } = useBiblioteca()
  const libro = libros.find((l) => l.id === id)
  const reducido = useReducedMotion()
  const [editando, setEditando] = useState(false)
  const [confirmarBorrar, setConfirmarBorrar] = useState(false)
  const cerrar = () => abrirLibro(null)

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('.hoja') && cerrar()
    document.addEventListener('keydown', tecla)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', tecla)
      document.body.style.overflow = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!libro) return null
  const susNotas = notas.filter((n) => n.libroId === id).sort((a, b) => a.creado.localeCompare(b.creado))
  const cambiar = (c: Partial<Libro>) => actualizar(libro.id, c)

  const cambiarEstado = (estado: Estado) => {
    const c: Partial<Libro> = { estado }
    if (estado === 'leido') {
      c.progreso = 100
      if (!libro.fin) c.fin = hoyISO()
    }
    if (estado === 'leyendo' && !libro.inicio) c.inicio = hoyISO()
    cambiar(c)
    avisar(`"${libro.titulo}" ahora está ${ESTADOS.find((e) => e.id === estado)?.donde.toLowerCase()}`)
  }

  const releer = () => {
    cambiar({ estado: 'leyendo', relecturas: libro.relecturas + 1, inicio: hoyISO(), fin: null, progreso: 0, paginaActual: null })
    avisar('De vuelta al atril. Que lo disfrutes otra vez.')
  }

  const polvo = libro.estado === 'pendiente' ? diasDesde(libro.desempolvado ?? libro.creado) : 0

  return createPortal(
    <motion.div className="velo velo-libro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && cerrar()}>
      <motion.article
        className="libro-abierto"
        role="dialog"
        aria-modal="true"
        aria-label={libro.titulo}
        initial={reducido ? false : { scale: 0.7, y: 40, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 26 }}
        style={{ '--c': libro.lomo.color, '--ct': libro.lomo.colorTexto } as CSSProperties}
      >
        <button className="cerrar-libro btn btn-icono" onClick={cerrar} aria-label="Cerrar libro">
          <Icono nombre="cerrar" />
        </button>

        {!reducido && (
          <motion.div
            className="tapa"
            aria-hidden="true"
            initial={{ rotateY: 0 }}
            animate={{ rotateY: -180 }}
            transition={{ delay: 0.35, duration: 0.95, ease: [0.6, 0.05, 0.25, 1] }}
          >
            <Portada libro={libro} className="tapa-portada" />
          </motion.div>
        )}

        {/* ---------- Página izquierda: la ficha ---------- */}
        <section className="pagina pagina-izq" aria-label="Ficha del libro">
          {editando ? (
            <>
              <h2 className="pagina-titulo-chico">Editar datos</h2>
              <FormularioDatos libro={libro} onCambio={cambiar} conEstado={false} />
              <button className="btn btn-primario" onClick={() => setEditando(false)}>Listo</button>
            </>
          ) : (
            <>
              <header className="ficha-cabeza">
                <Portada libro={libro} className="ficha-portada" />
                <div>
                  <h2 className="ficha-titulo">{libro.titulo}</h2>
                  {libro.subtitulo && <p className="ficha-subtitulo">{libro.subtitulo}</p>}
                  <p className="ficha-autor">{autoresTexto(libro.autores)}</p>
                  <p className="ficha-meta">
                    {[libro.anio, libro.editorial, libro.paginas && `${libro.paginas} páginas`].filter(Boolean).join(', ')}
                  </p>
                  {libro.generos.length > 0 && (
                    <ul className="ficha-generos">{libro.generos.map((g) => <li key={g}>{g}</li>)}</ul>
                  )}
                </div>
              </header>

              <div className="ficha-bloque">
                <span className="ficha-etiqueta">Dónde está</span>
                <div className="chips">
                  {ESTADOS.map((e) => (
                    <button key={e.id} className="chip" aria-pressed={libro.estado === e.id} onClick={() => cambiarEstado(e.id)}>
                      {e.nombre}
                    </button>
                  ))}
                </div>
              </div>

              {libro.estado !== 'deseado' && (
                <div className="ficha-bloque">
                  <span className="ficha-etiqueta">Tu calificación</span>
                  <Estrellas valor={libro.calificacion ?? 0} onCambio={(v) => cambiar({ calificacion: v || null })} />
                </div>
              )}

              {(libro.estado === 'leyendo' || libro.estado === 'abandonado') && (
                <Progreso libro={libro} onCambio={cambiar} />
              )}

              {libro.estado !== 'deseado' && libro.estado !== 'pendiente' && (
                <div className="ficha-bloque fila-campos">
                  <label className="campo">
                    <span>Empecé</span>
                    <input type="date" value={libro.inicio ?? ''} onChange={(e) => cambiar({ inicio: e.target.value || null })} />
                  </label>
                  {libro.estado === 'leido' && (
                    <label className="campo">
                      <span>Terminé</span>
                      <input type="date" value={libro.fin ?? ''} onChange={(e) => cambiar({ fin: e.target.value || null })} />
                    </label>
                  )}
                </div>
              )}

              <div className="ficha-bloque">
                <span className="ficha-etiqueta">Formato</span>
                <div className="chips">
                  {FORMATOS.map((f) => (
                    <button key={f.id} className="chip" aria-pressed={libro.formato === f.id} onClick={() => cambiar({ formato: f.id })}>
                      {f.nombre}
                    </button>
                  ))}
                </div>
              </div>

              {libro.estado === 'leido' && (
                <div className="ficha-bloque releer">
                  <p>
                    {libro.relecturas === 0
                      ? 'Lo has leído una vez.'
                      : `Lo has leído ${libro.relecturas + 1} veces. El lomo ya lo nota.`}
                  </p>
                  <button className="btn" onClick={releer}>Volver a leerlo</button>
                </div>
              )}

              {polvo > 30 && (
                <div className="ficha-bloque releer">
                  <p>Lleva {tiempoHumano(polvo)} esperando en la pila.</p>
                  <button className="btn" onClick={() => { cambiar({ desempolvado: new Date().toISOString() }); avisar('Desempolvado. Ahora sí, ¿lo empiezas?') }}>
                    <Icono nombre="plumero" /> Desempolvar
                  </button>
                </div>
              )}

              <Prestamo libro={libro} onCambio={cambiar} />

              <div className="ficha-acciones">
                <button className="btn" onClick={() => setEditando(true)}><Icono nombre="lapiz" /> Editar datos</button>
                <button className="btn" onClick={() => setModal({ tipo: 'lomo', libroId: libro.id })}><Icono nombre="pincel" /> Cambiar lomo</button>
                {confirmarBorrar ? (
                  <span className="confirmar">
                    ¿Seguro? Se borran también sus notas.
                    <button className="btn btn-peligro" onClick={() => borrarLibro(libro.id)}>Sí, sacarlo</button>
                    <button className="btn btn-texto" onClick={() => setConfirmarBorrar(false)}>No</button>
                  </span>
                ) : (
                  <button className="btn btn-peligro" onClick={() => setConfirmarBorrar(true)}><Icono nombre="basura" /> Sacar de la biblioteca</button>
                )}
              </div>
            </>
          )}
        </section>

        {/* ---------- Página derecha: reseña y notas ---------- */}
        <section className="pagina pagina-der" aria-label="Reseña y notas">
          <Resena libro={libro} onGuardar={(resena) => cambiar({ resena })} />
          <Notas libroId={libro.id} notas={susNotas} />
          {libro.descripcion && (
            <details className="sinopsis">
              <summary>Sinopsis de la editorial</summary>
              <p>{libro.descripcion.replace(/<[^>]+>/g, '')}</p>
            </details>
          )}
          <p className="pagina-pie">
            En tu biblioteca desde el {fechaLarga(libro.creado)}
          </p>
        </section>
      </motion.article>
    </motion.div>,
    document.body
  )
}

/* ---------- Estrellas con medias ---------- */

function Estrellas({ valor, onCambio }: { valor: number; onCambio: (v: number) => void }) {
  const [sobre, setSobre] = useState<number | null>(null)
  const mostrado = sobre ?? valor
  return (
    <div className="estrellas" role="radiogroup" aria-label="Calificación" onMouseLeave={() => setSobre(null)}>
      {[1, 2, 3, 4, 5].map((n) => {
        const lleno = clamp(mostrado - (n - 1), 0, 1)
        return (
          <span key={n} className="estrella" style={{ '--lleno': `${lleno * 100}%` } as CSSProperties}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z" />
            </svg>
            {[n - 0.5, n].map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={valor === v}
                aria-label={`${v} de 5`}
                className={v % 1 ? 'mitad-izq' : 'mitad-der'}
                onMouseEnter={() => setSobre(v)}
                onFocus={() => setSobre(v)}
                onBlur={() => setSobre(null)}
                onClick={() => onCambio(valor === v ? 0 : v)}
              />
            ))}
          </span>
        )
      })}
      <span className="estrellas-num">{valor ? valor.toLocaleString('es') : 'Sin calificar'}</span>
    </div>
  )
}

/* ---------- Progreso de lectura ---------- */

function Progreso({ libro, onCambio }: { libro: Libro; onCambio: (c: Partial<Libro>) => void }) {
  const [pag, setPag] = useState(String(libro.paginaActual ?? ''))
  useEffect(() => setPag(String(libro.paginaActual ?? '')), [libro.paginaActual])
  return (
    <div className="ficha-bloque progreso">
      <span className="ficha-etiqueta">{libro.estado === 'abandonado' ? 'Hasta dónde llegaste' : 'Cuánto llevas'}</span>
      <div className="progreso-fila">
        {libro.paginas ? (
          <label className="progreso-pag">
            Página
            <input
              inputMode="numeric"
              value={pag}
              onChange={(e) => setPag(e.target.value.replace(/\D/g, ''))}
              onBlur={() => {
                const n = parseInt(pag, 10)
                if (Number.isNaN(n)) return
                onCambio({ paginaActual: n, progreso: clamp(Math.round((n / libro.paginas!) * 100), 0, 100) })
              }}
            />
            de {libro.paginas}
          </label>
        ) : null}
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={libro.progreso}
          aria-label="Porcentaje leído"
          onChange={(e) => {
            const p = Number(e.target.value)
            onCambio({ progreso: p, paginaActual: libro.paginas ? Math.round((p / 100) * libro.paginas) : libro.paginaActual })
          }}
        />
        <span className="progreso-num">{libro.progreso}%</span>
      </div>
    </div>
  )
}

/* ---------- Préstamo ---------- */

function Prestamo({ libro, onCambio }: { libro: Libro; onCambio: (c: Partial<Libro>) => void }) {
  const [abierto, setAbierto] = useState(false)
  const [quien, setQuien] = useState('')
  if (libro.estado === 'deseado') return null
  if (libro.prestadoA)
    return (
      <div className="ficha-bloque prestamo">
        <p>
          <Icono nombre="prestamo" /> Lo tiene <b>{libro.prestadoA}</b>
          {libro.prestadoDesde && ` desde el ${fechaLarga(libro.prestadoDesde)}`} ({tiempoHumano(diasDesde(libro.prestadoDesde))}).
        </p>
        <button className="btn" onClick={() => onCambio({ prestadoA: null, prestadoDesde: null })}>Me lo devolvieron</button>
      </div>
    )
  return abierto ? (
    <form
      className="ficha-bloque prestamo-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!quien.trim()) return
        onCambio({ prestadoA: quien.trim(), prestadoDesde: hoyISO() })
        setAbierto(false)
      }}
    >
      <label className="campo">
        <span>¿A quién se lo prestaste?</span>
        <input autoFocus value={quien} onChange={(e) => setQuien(e.target.value)} placeholder="Nombre" />
      </label>
      <button className="btn btn-primario" type="submit" disabled={!quien.trim()}>Anotar préstamo</button>
      <button className="btn btn-texto" type="button" onClick={() => setAbierto(false)}>Cancelar</button>
    </form>
  ) : (
    <button className="btn btn-texto enlace-prestamo" onClick={() => setAbierto(true)}>
      <Icono nombre="prestamo" /> Lo presté
    </button>
  )
}

/* ---------- Reseña ---------- */

function Resena({ libro, onGuardar }: { libro: Libro; onGuardar: (t: string) => void }) {
  const [texto, setTexto] = useState(libro.resena ?? '')
  const [estado, setEstado] = useState<'' | 'guardando' | 'guardado'>('')
  const timer = useRef<number>(0)
  const ultimo = useRef(libro.resena ?? '')

  const programar = (t: string) => {
    setTexto(t)
    setEstado('guardando')
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      if (t !== ultimo.current) {
        ultimo.current = t
        onGuardar(t)
      }
      setEstado('guardado')
    }, 800)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <div className="resena">
      <div className="resena-cabeza">
        <h3>Mi reseña</h3>
        <span className="resena-estado" role="status">{estado === 'guardando' ? 'Guardando…' : estado === 'guardado' ? 'Guardada' : ''}</span>
      </div>
      <textarea
        className="papel-rayado"
        value={texto}
        placeholder={libro.estado === 'deseado' ? 'Por qué lo quieres leer…' : 'Qué te dejó este libro…'}
        onChange={(e) => programar(e.target.value)}
        rows={7}
      />
    </div>
  )
}

/* ---------- Notas y citas como post-its ---------- */

const COLORES: ColorNota[] = ['amarillo', 'rosa', 'verde', 'azul']

function Notas({ libroId, notas }: { libroId: string; notas: Nota[] }) {
  const { guardarNota, borrarNota } = useBiblioteca()
  const [tipo, setTipo] = useState<Nota['tipo']>('nota')
  const [texto, setTexto] = useState('')
  const [pagina, setPagina] = useState('')
  const [color, setColor] = useState<ColorNota>('amarillo')

  const pegar = () => {
    if (!texto.trim()) return
    guardarNota({ id: uid(), libroId, tipo, texto: texto.trim(), pagina: pagina ? Number(pagina) : null, color, creado: new Date().toISOString() })
    setTexto('')
    setPagina('')
  }

  return (
    <div className="notas">
      <h3>Notas y citas</h3>
      {notas.length > 0 && (
        <ul className="postits">
          {notas.map((n, i) => (
            <li key={n.id} className={`postit postit-${n.color} ${n.tipo === 'cita' ? 'postit-cita' : ''}`} style={{ '--giro': `${(i % 3) - 1}deg` } as CSSProperties}>
              <p>{n.tipo === 'cita' ? `“${n.texto}”` : n.texto}</p>
              <div className="postit-pie">
                <span>{n.pagina ? `pág. ${n.pagina}` : n.tipo === 'cita' ? 'cita' : ''}</span>
                <button onClick={() => borrarNota(n.id)} aria-label="Borrar nota"><Icono nombre="basura" tam={16} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className={`nueva-nota postit-${color}`}>
        <div className="nueva-nota-tipo" role="radiogroup" aria-label="Tipo">
          <button type="button" role="radio" aria-checked={tipo === 'nota'} onClick={() => setTipo('nota')}>Nota</button>
          <button type="button" role="radio" aria-checked={tipo === 'cita'} onClick={() => setTipo('cita')}>Cita</button>
        </div>
        <textarea
          value={texto}
          rows={3}
          placeholder={tipo === 'cita' ? 'Copia la frase que quieres guardar' : 'Lo que pensaste mientras leías'}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) pegar()
          }}
        />
        <div className="nueva-nota-pie">
          <input inputMode="numeric" placeholder="pág." value={pagina} onChange={(e) => setPagina(e.target.value.replace(/\D/g, ''))} aria-label="Página" />
          <div className="colores" role="radiogroup" aria-label="Color del post-it">
            {COLORES.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={c} className={`color-punto postit-${c}`} onClick={() => setColor(c)} />
            ))}
          </div>
          <button className="btn btn-primario" type="button" disabled={!texto.trim()} onClick={pegar}>Pegar</button>
        </div>
      </div>
    </div>
  )
}
