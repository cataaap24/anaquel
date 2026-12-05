import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as PE } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { useBiblioteca } from '../../lib/store'
import type { Formato, Libro } from '../../lib/types'
import { ORDENES, SIN_FILTRO, ordenar, pasa, type Filtro, type Orden } from '../../lib/orden'
import { autoresTexto, clamp } from '../../lib/util'
import { Decoracion, HITOS } from '../Decoraciones'
import { Icono } from '../Icono'
import { Calendario, Cortinas, Escalera, Guirnalda, LamparaPie, Mesita, Pared, Piso, PlantaGrande, Reloj, Sillon, Tapete, Ventana, momentoActual, type Momento } from './Escenografia'
import { Estante } from './Estante'
import { Caja, Corcho, LibroEnMesa, Pila } from './Rincon'

/* La escena mide 1600 x 1000 unidades; la cámara la escala y la mueve. */
const W = 1600
const H = 1000

type Zona = 'cuarto' | 'estanteria' | 'lectura' | 'tablero' | 'caja'

const ZONAS: Record<Exclude<Zona, 'cuarto'>, { x: number; y: number; w: number; h: number; titulo: string; pista: string }> = {
  estanteria: { x: 96, y: 0, w: 870, h: 790, titulo: 'La estantería', pista: 'Lo que ya leíste' },
  lectura: { x: 640, y: 420, w: 960, h: 580, titulo: 'El rincón de lectura', pista: 'Lo que lees y lo que te espera' },
  tablero: { x: 1300, y: 110, w: 300, h: 300, titulo: 'Tablero de deseos', pista: 'Los que quieres tener' },
  caja: { x: 400, y: 640, w: 640, h: 360, titulo: 'Abandonados', pista: 'Los que soltaste' }
}

const ALTO_BARRA = 64

function useTamano() {
  const [t, setT] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const f = () => setT({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return t
}

export function Habitacion() {
  const { libros, abrirLibro, setModal, setVista, cargarEjemplos, libroAbierto, modal } = useBiblioteca()
  const reducido = useReducedMotion()
  const vp = useTamano()
  const [zona, setZona] = useState<Zona>('cuarto')
  const [momentoElegido, setMomentoElegido] = useState<Momento | null>(null)
  const [reloj, setReloj] = useState(() => momentoActual())
  const momento = momentoElegido ?? reloj
  const [lampara, setLampara] = useState<boolean | null>(null)
  const lamparaOn = lampara ?? momento !== 'manana'
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [arrastrando, setArrastrando] = useState(false)
  const arrastre = useRef<{ x: number; y: number; px: number; py: number; movio: boolean } | null>(null)
  const [orden, setOrden] = useState<Orden>('fecha')
  const [filtro, setFiltro] = useState<Filtro>(SIN_FILTRO)
  const [intro, setIntro] = useState(!reducido)

  useEffect(() => {
    const t = setInterval(() => setReloj(momentoActual()), 60000)
    const i = setTimeout(() => setIntro(false), 1600)
    return () => {
      clearInterval(t)
      clearTimeout(i)
    }
  }, [])

  // Escape devuelve la cámara al cuarto, si no hay ninguna ventana abierta encima
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && zona !== 'cuarto' && !libroAbierto && !modal) setZona('cuarto')
    }
    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  }, [zona, libroAbierto, modal])

  useEffect(() => {
    document.documentElement.dataset.zona = zona === 'cuarto' ? '' : 'activa'
    return () => {
      document.documentElement.dataset.zona = ''
    }
  }, [zona])

  const irA = (z: Zona) => {
    setPan({ x: 0, y: 0 })
    setZona(z)
  }

  /* ---------- Cámara ---------- */
  const camara = useMemo(() => {
    const r = zona === 'cuarto' ? { x: 0, y: 0, w: W, h: H } : ZONAS[zona]
    const arriba = zona === 'cuarto' ? 0 : ALTO_BARRA + (vp.w < 760 ? 56 : 0)
    const aw = vp.w
    const ah = vp.h - arriba
    let s: number
    if (zona === 'cuarto') s = Math.max(aw / r.w, ah / r.h)
    else {
      s = Math.min(aw / r.w, ah / r.h, 2.2) * 0.96
      // En pantallas angostas se prioriza que se lea: se llena el alto y se recorre de lado
      if (s * r.w < aw * 0.98 && s < 0.85) s = Math.min((ah / r.h) * 0.96, 1.25)
    }
    // Nunca mostrar lo que hay fuera de la escena
    const s2 = Math.max(s, vp.w / W, vp.h / H)
    s = s2
    const baseX = clamp((aw - r.w * s) / 2 - r.x * s, vp.w - W * s, 0)
    const baseY = clamp(arriba + (ah - r.h * s) / 2 - r.y * s, vp.h - H * s, zona === 'cuarto' ? 0 : arriba)
    // Límites del arrastre: no dejar ver fuera de la zona (o de la escena)
    const lim = (tam: number, disponible: number) => Math.max(0, (tam * s - disponible) / 2)
    const lx = lim(r.w, aw)
    const ly = lim(r.h, ah)
    return { s, baseX, baseY, lx, ly }
  }, [zona, vp])

  const px = clamp(clamp(pan.x, -camara.lx, camara.lx) + camara.baseX, vp.w - W * camara.s, 0) - camara.baseX
  const py = clamp(clamp(pan.y, -camara.ly, camara.ly) + camara.baseY, vp.h - H * camara.s, Math.max(0, camara.baseY)) - camara.baseY
  const puedeArrastrar = camara.lx > 2 || camara.ly > 2

  const bajar = (e: PE) => {
    if (!puedeArrastrar) return
    arrastre.current = { x: e.clientX, y: e.clientY, px, py, movio: false }
  }
  const mover = (e: PE) => {
    const a = arrastre.current
    if (!a) return
    const dx = e.clientX - a.x
    const dy = e.clientY - a.y
    if (!a.movio && Math.hypot(dx, dy) > 6) {
      a.movio = true
      setArrastrando(true)
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
    if (a.movio) setPan({ x: a.px + dx, y: a.py + dy })
  }
  const soltar = () => {
    const a = arrastre.current
    arrastre.current = null
    if (a?.movio) setTimeout(() => setArrastrando(false), 0)
  }
  const clickCaptura = (e: React.MouseEvent) => {
    if (arrastrando) {
      e.stopPropagation()
      e.preventDefault()
    }
  }

  /* ---------- Datos ---------- */
  const por = (e: Libro['estado']) => libros.filter((l) => l.estado === e)
  const leidos = por('leido')
  const ordenados = useMemo(() => ordenar(leidos, orden), [leidos, orden])
  const dependencia = `${orden}|${ordenados.map((l) => l.id + (l.prestadoA ? 'p' : '')).join(',')}`
  const coincide = useCallback((l: Libro) => pasa(l, filtro), [filtro])
  const generos = useMemo(() => [...new Set(libros.flatMap((l) => l.generos))].sort((a, b) => a.localeCompare(b, 'es')), [libros])
  const anio = new Date().getFullYear()
  const leidosAnio = leidos.filter((l) => l.fin?.startsWith(String(anio))).length
  const hitos = new Set(HITOS.filter((h) => leidos.length >= h.libros).map((h) => h.id))
  const filtrando = !!(filtro.texto || filtro.genero || filtro.formato)
  const coincidencias = filtrando ? leidos.filter(coincide).length : leidos.length

  const abrir = (id: string) => abrirLibro(id)
  const vacia = libros.length === 0

  return (
    <div
      className={`camara momento-${momento} ${lamparaOn ? 'lampara-on' : ''} ${zona === 'cuarto' ? 'en-cuarto' : 'en-zona'} ${arrastrando ? 'arrastrando' : ''} ${puedeArrastrar ? 'arrastrable' : ''}`}
      onPointerDown={bajar}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onClickCapture={clickCaptura}
    >
      <div
        className="escena"
        style={{ width: W, height: H, transform: `translate(${camara.baseX + px}px, ${camara.baseY + py}px) scale(${camara.s})` }}
      >
        <Pared />
        <Piso />

        <div className="pieza-escena" style={{ left: 850, top: 26 }}><Cortinas /></div>
        <div className="pieza-escena" style={{ left: 940, top: 56 }}>
          <Ventana momento={momento} onClick={() => setMomentoElegido(siguienteMomento(momento))} />
        </div>
        {hitos.has('globo') && <div className="pieza-escena" style={{ left: 1182, top: 302 }}><Decoracion id="globo" /></div>}

        <div className="pieza-escena" style={{ left: 1438, top: 22 }}><Reloj /></div>
        <div className="pieza-escena corcho-marco" style={{ left: 1392, top: 142, width: 196, height: 230 }}>
          <Corcho libros={por('deseado')} abrir={abrir} />
        </div>
        <div className="pieza-escena" style={{ left: 1404, top: 388 }}>
          <Calendario anio={anio} leidos={leidosAnio} onClick={() => setVista('anio')} />
        </div>

        <Estante libros={ordenados} totalLeidos={leidos.length} coincide={coincide} dependencia={dependencia} abrir={abrir} />
        <div className="pieza-escena" style={{ left: 40, top: 64 }}><Escalera /></div>
        <Guirnalda />
        {hitos.has('planta') && <div className="pieza-escena" style={{ left: -42, top: 592 }}><PlantaGrande /></div>}

        <div className="pieza-escena" style={{ left: 790, top: 846 }}><Tapete /></div>
        <div className="pieza-escena" style={{ left: 1452, top: 482 }}>
          <LamparaPie encendida={lamparaOn} />
        </div>
        <div className="pieza-escena" style={{ left: 1012, top: 556 }}><Sillon /></div>
        <div className="pieza-escena" style={{ left: 1338, top: 742 }}><Mesita /></div>
        {hitos.has('vela') && <div className="pieza-escena vela-mesa" style={{ left: 1440, top: 676 }}><Decoracion id="vela" /></div>}
        <div className="pieza-escena" style={{ left: 1354, top: 680 }}>
          <LibroEnMesa libros={por('leyendo')} abrir={abrir} />
        </div>
        {hitos.has('gato') && <div className="pieza-escena" style={{ left: 870, top: 900 }}><Decoracion id="gato" /></div>}
        <div className="pieza-escena pila-pos" style={{ left: 880, top: 400, height: 560 }}>
          <Pila libros={por('pendiente')} abrir={abrir} />
        </div>
        <div className="pieza-escena" style={{ left: 556, top: 826 }}>
          <Caja libros={por('abandonado')} abrir={abrir} />
        </div>

        {/* Luz: rayo de la ventana, penumbra de la noche y el halo de las lámparas */}
        <div className="rayo" aria-hidden="true">
          {!reducido && Array.from({ length: 14 }, (_, i) => (
            <i key={i} className="mota" style={{ left: `${20 + ((i * 37) % 60)}%`, top: `${10 + ((i * 53) % 80)}%`, animationDelay: `${i * 0.9}s` }} />
          ))}
        </div>
        <div className={`penumbra ${lamparaOn ? 'con-lampara' : ''}`} aria-hidden="true" />
        <div className={`halo ${lamparaOn ? 'prendido' : ''}`} aria-hidden="true" />

        <button className="toque-lampara" onClick={() => setLampara(!lamparaOn)} aria-label={lamparaOn ? 'Apagar la lámpara' : 'Prender la lámpara'} aria-pressed={lamparaOn} />

        {/* Zonas que se pueden tocar desde lejos */}
        {zona === 'cuarto' &&
          (Object.keys(ZONAS) as Exclude<Zona, 'cuarto'>[]).map((z) => {
            const r = ZONAS[z]
            return (
              <button
                key={z}
                className={`zona-toque zona-${z}`}
                style={{ left: r.x, top: r.y, width: r.w, height: r.h }}
                onClick={() => irA(z)}
                aria-label={`Acercarse a ${r.titulo.toLowerCase()}`}
              >
                <span className="zona-etiqueta">
                  <b>{r.titulo}</b>
                  <span>{r.pista}</span>
                </span>
              </button>
            )
          })}
      </div>

      {intro && <div className="telon" aria-hidden="true" />}
      {zona === 'cuarto' && puedeArrastrar && !vacia && <p className="pista-arrastre">Desliza para recorrer el cuarto</p>}

      {/* ---------- Controles sobre la escena ---------- */}
      <AnimatePresence>
        {zona === 'cuarto' && !vacia && (
          <motion.nav
            className="atajos"
            aria-label="Rincones del cuarto"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
          >
            {(Object.keys(ZONAS) as Exclude<Zona, 'cuarto'>[]).map((z) => (
              <button key={z} className="atajo" onClick={() => irA(z)}>{ZONAS[z].titulo}</button>
            ))}
            <span className="atajos-sep" aria-hidden="true" />
            <button className="atajo" onClick={() => setMomentoElegido(siguienteMomento(momento))} aria-label="Cambiar la hora del día">
              {momento === 'manana' ? 'Mañana' : momento === 'tarde' ? 'Tarde' : 'Noche'}
            </button>
          </motion.nav>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {zona !== 'cuarto' && (
          <motion.div className="barra-zona" initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }}>
            <button className="btn volver" onClick={() => irA('cuarto')} aria-label="Volver al cuarto">
              <Icono nombre="atras" /> <span>Volver al cuarto</span>
            </button>
            <h1 className="zona-titulo">{ZONAS[zona].titulo}</h1>
            {zona === 'estanteria' && (
              <HerramientasEstante
                orden={orden}
                setOrden={setOrden}
                filtro={filtro}
                setFiltro={setFiltro}
                generos={generos}
                total={coincidencias}
                filtrando={filtrando}
              />
            )}
            {zona === 'lectura' && (
              <div className="zona-acciones">
                <button className="btn" onClick={() => setModal({ tipo: 'que-leo' })}><Icono nombre="dado" /> ¿Qué leo ahora?</button>
                <button className="btn" onClick={() => setModal({ tipo: 'agregar', estado: 'pendiente' })}><Icono nombre="mas" /> Pendiente</button>
              </div>
            )}
            {zona === 'tablero' && (
              <div className="zona-acciones">
                <button className="btn" onClick={() => setModal({ tipo: 'agregar', estado: 'deseado' })}><Icono nombre="mas" /> Agregar deseo</button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {zona === 'lectura' && <PanelLectura libros={por('leyendo')} pendientes={por('pendiente').length} />}
        {zona === 'tablero' && <PanelDeseos libros={por('deseado')} />}
        {zona === 'caja' && <PanelCaja libros={por('abandonado')} />}
      </AnimatePresence>

      {vacia && (
        <div className="bienvenida-carta">
          <h1>Tu cuarto está listo. Falta el primer libro.</h1>
          <p>
            Escanea el código de barras de un libro que tengas cerca o búscalo por título. Anaquel trae la portada,
            los datos y arma el lomo con sus colores.
          </p>
          <div className="fila-botones">
            <button className="btn btn-primario" onClick={() => setModal({ tipo: 'agregar' })}><Icono nombre="mas" /> Agregar mi primer libro</button>
            <button className="btn" onClick={() => cargarEjemplos()}>Ver con libros de ejemplo</button>
          </div>
        </div>
      )}
    </div>
  )
}

function siguienteMomento(m: Momento): Momento {
  return m === 'manana' ? 'tarde' : m === 'tarde' ? 'noche' : 'manana'
}

/* ---------- Herramientas de la estantería ---------- */

function HerramientasEstante(p: {
  orden: Orden; setOrden: (o: Orden) => void; filtro: Filtro; setFiltro: (f: Filtro) => void
  generos: string[]; total: number; filtrando: boolean
}) {
  const { filtro, setFiltro } = p
  return (
    <div className="zona-herramientas" role="search">
      <label className="buscador">
        <Icono nombre="buscar" tam={18} />
        <span className="sr-only">Buscar en la estantería</span>
        <input type="search" placeholder="Buscar en la estantería" value={filtro.texto} onChange={(e) => setFiltro({ ...filtro, texto: e.target.value })} />
      </label>
      <label className="selector">
        <span>Ordenar</span>
        <select value={p.orden} onChange={(e) => p.setOrden(e.target.value as Orden)}>
          {ORDENES.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
        </select>
      </label>
      <label className="selector">
        <span>Género</span>
        <select value={filtro.genero} onChange={(e) => setFiltro({ ...filtro, genero: e.target.value })}>
          <option value="">Todos</option>
          {p.generos.map((g) => <option key={g}>{g}</option>)}
        </select>
      </label>
      <label className="selector">
        <span>Formato</span>
        <select value={filtro.formato} onChange={(e) => setFiltro({ ...filtro, formato: e.target.value as Formato | '' })}>
          <option value="">Todos</option>
          <option value="fisico">Físico</option>
          <option value="ebook">Ebook</option>
          <option value="audiolibro">Audiolibro</option>
        </select>
      </label>
      {p.filtrando && (
        <button className="btn btn-texto" onClick={() => setFiltro(SIN_FILTRO)}>
          {p.total === 1 ? '1 coincide' : `${p.total} coinciden`}, quitar filtro
        </button>
      )}
    </div>
  )
}

/* ---------- Paneles de cada rincón ---------- */

function PanelLectura({ libros, pendientes }: { libros: Libro[]; pendientes: number }) {
  const { abrirLibro, actualizar, setModal } = useBiblioteca()
  const [principal, ...otros] = [...libros].sort((a, b) => b.actualizado.localeCompare(a.actualizado))
  const [pagina, setPagina] = useState('')
  const guardar = () => {
    const n = parseInt(pagina, 10)
    if (!principal || Number.isNaN(n)) return
    const progreso = principal.paginas ? clamp(Math.round((n / principal.paginas) * 100), 0, 100) : principal.progreso
    actualizar(principal.id, { paginaActual: n, progreso })
    setPagina('')
  }
  return (
    <motion.aside className="panel-zona" initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -30, opacity: 0 }} aria-label="Lo que estás leyendo">
      {!principal ? (
        <>
          <p className="panel-pre">Sobre la mesa no hay nada abierto.</p>
          <p className="nota-suave">Tienes {pendientes} {pendientes === 1 ? 'libro' : 'libros'} en la pila del piso.</p>
          <button className="btn btn-primario" onClick={() => setModal({ tipo: 'que-leo' })}><Icono nombre="dado" /> Elegir uno</button>
        </>
      ) : (
        <>
          <p className="panel-pre">Estás leyendo</p>
          <button className="panel-libro" onClick={() => abrirLibro(principal.id)}>
            <span className="panel-titulo">{principal.titulo}</span>
            <span className="panel-autor">{autoresTexto(principal.autores)}</span>
          </button>
          <div className="panel-barra" style={{ '--p': `${principal.progreso}%` } as CSSProperties}>
            <span>{principal.progreso}%</span>
          </div>
          <form className="pagina-rapida" onSubmit={(e) => { e.preventDefault(); guardar() }}>
            <label htmlFor="pag-rapida">Voy en la página</label>
            <input id="pag-rapida" inputMode="numeric" placeholder={String(principal.paginaActual ?? '')} value={pagina} onChange={(e) => setPagina(e.target.value.replace(/\D/g, ''))} />
            {principal.paginas && <span className="pag-de">de {principal.paginas}</span>}
            <button className="btn btn-icono" aria-label="Guardar página" disabled={!pagina}><Icono nombre="check" /></button>
          </form>
          {otros.length > 0 && (
            <p className="nota-suave">
              También: {otros.map((l, i) => (
                <span key={l.id}>
                  {i > 0 && ', '}
                  <button className="enlace" onClick={() => abrirLibro(l.id)}>{l.titulo}</button> ({l.progreso}%)
                </span>
              ))}
            </p>
          )}
          <p className="nota-suave">{pendientes} {pendientes === 1 ? 'libro espera' : 'libros esperan'} en la pila. Pasa el mouse sobre los más viejos para ver cuánto polvo llevan.</p>
        </>
      )}
    </motion.aside>
  )
}

function PanelDeseos({ libros }: { libros: Libro[] }) {
  const { actualizar, avisar, abrirLibro } = useBiblioteca()
  return (
    <motion.aside className="panel-zona" initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -30, opacity: 0 }} aria-label="Lista de deseos">
      <p className="panel-pre">{libros.length ? `${libros.length} ${libros.length === 1 ? 'libro clavado' : 'libros clavados'}` : 'El tablero está vacío'}</p>
      <ul className="lista-deseos">
        {libros.map((l) => (
          <li key={l.id}>
            <button className="enlace" onClick={() => abrirLibro(l.id)}>{l.titulo}</button>
            <span>{l.autores[0]}</span>
            <button
              className="btn btn-texto"
              onClick={() => {
                actualizar(l.id, { estado: 'pendiente', creado: new Date().toISOString() })
                avisar(`"${l.titulo}" pasó a la pila de pendientes`, () => actualizar(l.id, { estado: 'deseado' }))
              }}
            >
              Ya lo tengo
            </button>
          </li>
        ))}
      </ul>
    </motion.aside>
  )
}

function PanelCaja({ libros }: { libros: Libro[] }) {
  const { abrirLibro } = useBiblioteca()
  return (
    <motion.aside className="panel-zona" initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -30, opacity: 0 }} aria-label="Libros abandonados">
      <p className="panel-pre">{libros.length ? 'Soltarlos también cuenta' : 'Ningún libro abandonado'}</p>
      <ul className="lista-deseos">
        {libros.map((l) => (
          <li key={l.id}>
            <button className="enlace" onClick={() => abrirLibro(l.id)}>{l.titulo}</button>
            <span>llegaste al {l.progreso}%</span>
          </li>
        ))}
      </ul>
    </motion.aside>
  )
}
