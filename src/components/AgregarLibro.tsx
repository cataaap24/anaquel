import { useCallback, useEffect, useRef, useState } from 'react'
import type { Estado, Libro } from '../lib/types'
import { ESTADOS } from '../lib/types'
import { useBiblioteca } from '../lib/store'
import { buscarPorIsbn, buscarTexto, esIsbn, limpiarIsbn, type Resultado } from '../lib/catalogo'
import { nuevoLibro } from '../lib/nuevo'
import { hoyISO } from '../lib/util'
import { Escaner } from './Escaner'
import { DisenadorLomo } from './DisenadorLomo'
import { FormularioDatos } from './FormularioDatos'
import { Hoja } from './Hoja'
import { Icono } from './Icono'

type Via = 'escanear' | 'buscar' | 'mano'

export function AgregarLibro({ estadoInicial }: { estadoInicial?: Estado }) {
  const { setModal, guardarLibro, subirFoto, libros, avisar } = useBiblioteca()
  const [via, setVia] = useState<Via>('buscar')
  const [borrador, setBorrador] = useState<Libro | null>(null)
  const [paso, setPaso] = useState<'datos' | 'lomo'>('datos')
  const [foto, setFoto] = useState<Blob | null>(null)
  const [guardando, setGuardando] = useState(false)
  const cerrar = () => setModal(null)

  const desdeResultado = useCallback(
    (r: Resultado | null, isbnLeido?: string) => {
      const estado = estadoInicial ?? 'pendiente'
      const base = r
        ? { titulo: r.titulo, subtitulo: r.subtitulo, autores: r.autores, editorial: r.editorial, anio: r.anio, paginas: r.paginas, generos: r.generos, idioma: r.idioma, descripcion: r.descripcion, portadaUrl: r.portadaUrl, isbn: r.isbn }
        : { titulo: '', isbn: isbnLeido }
      setBorrador(
        nuevoLibro({
          ...base,
          estado,
          ...(estado === 'leido' ? { fin: hoyISO(), progreso: 100 } : {}),
          ...(estado === 'leyendo' ? { inicio: hoyISO() } : {})
        })
      )
      setPaso('datos')
    },
    [estadoInicial]
  )

  const repetido = borrador?.isbn ? libros.find((l) => l.isbn && limpiarIsbn(l.isbn) === limpiarIsbn(borrador.isbn!)) : undefined

  const guardar = async () => {
    if (!borrador || !borrador.titulo.trim()) return
    setGuardando(true)
    let libro = { ...borrador, titulo: borrador.titulo.trim() }
    try {
      if (foto && libro.lomo.modo === 'foto') {
        const { ruta, url } = await subirFoto(libro.id, foto)
        libro = { ...libro, lomo: { ...libro.lomo, fotoRuta: ruta, fotoUrl: url } }
      }
      await guardarLibro(libro)
      const donde = ESTADOS.find((e) => e.id === libro.estado)?.donde.toLowerCase()
      avisar(`"${libro.titulo}" quedó ${donde}`)
      cerrar()
    } catch (e: any) {
      avisar(`No se pudo guardar: ${e.message}`)
    } finally {
      setGuardando(false)
    }
  }

  const titulo = !borrador ? 'Agregar un libro' : paso === 'datos' ? 'Revisa los datos' : 'Diseña el lomo'

  return (
    <Hoja titulo={titulo} onCerrar={cerrar} ancha={!!borrador}>
      {!borrador && (
        <>
          <div className="vias" role="tablist" aria-label="Cómo agregar el libro">
            <button role="tab" aria-selected={via === 'escanear'} className="via" onClick={() => setVia('escanear')}>
              <Icono nombre="codigo" /> Escanear código
            </button>
            <button role="tab" aria-selected={via === 'buscar'} className="via" onClick={() => setVia('buscar')}>
              <Icono nombre="buscar" /> Buscar
            </button>
            <button role="tab" aria-selected={via === 'mano'} className="via" onClick={() => setVia('mano')}>
              <Icono nombre="lapiz" /> Escribirlo yo
            </button>
          </div>
          {via === 'escanear' && <ViaEscaner onResultado={desdeResultado} />}
          {via === 'buscar' && <ViaBuscar onResultado={desdeResultado} />}
          {via === 'mano' && (
            <div className="via-mano">
              <p className="nota-suave">Para libros raros, ediciones viejas o los que no aparecen en ninguna búsqueda.</p>
              <button className="btn btn-primario" onClick={() => desdeResultado(null)}>
                Empezar con una ficha en blanco
              </button>
            </div>
          )}
        </>
      )}

      {borrador && paso === 'datos' && (
        <>
          {repetido && (
            <p className="alerta">
              Ya tienes este libro ({repetido.estado === 'deseado' ? 'en tu tablero de deseos' : ESTADOS.find((e) => e.id === repetido.estado)?.donde.toLowerCase()}). Si es otra copia, sigue sin problema.
            </p>
          )}
          <FormularioDatos libro={borrador} onCambio={(c) => setBorrador({ ...borrador, ...c })} />
          {borrador.estado === 'leido' && (
            <div className="fila-campos">
              <label className="campo">
                <span>Lo terminé el</span>
                <input type="date" value={borrador.fin ?? ''} onChange={(e) => setBorrador({ ...borrador, fin: e.target.value || null })} />
              </label>
            </div>
          )}
          <div className="pie-hoja">
            <button className="btn btn-texto" onClick={() => setBorrador(null)}>
              <Icono nombre="atras" /> Buscar otro
            </button>
            <button className="btn btn-primario" disabled={!borrador.titulo.trim()} onClick={() => setPaso('lomo')}>
              Siguiente: el lomo
            </button>
          </div>
        </>
      )}

      {borrador && paso === 'lomo' && (
        <>
          <DisenadorLomo
            libro={borrador}
            onCambio={(lomo) => setBorrador((b) => (b ? { ...b, lomo } : b))}
            onFoto={(blob) => setFoto(blob)}
          />
          <div className="pie-hoja">
            <button className="btn btn-texto" onClick={() => setPaso('datos')}>
              <Icono nombre="atras" /> Datos
            </button>
            <button className="btn btn-primario" disabled={guardando} onClick={guardar}>
              {guardando ? 'Guardando…' : 'Poner en la biblioteca'}
            </button>
          </div>
        </>
      )}
    </Hoja>
  )
}

function ViaEscaner({ onResultado }: { onResultado: (r: Resultado | null, isbn?: string) => void }) {
  const [isbn, setIsbn] = useState('')
  const [buscando, setBuscando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const [intento, setIntento] = useState(0)

  const buscar = useCallback(
    async (codigo: string) => {
      setBuscando(true)
      setMensaje('')
      const r = await buscarPorIsbn(codigo).catch(() => null)
      setBuscando(false)
      if (r) onResultado(r)
      else {
        setMensaje(`No encontré el ISBN ${codigo} en Google Books ni en Open Library. Puedes llenar la ficha a mano.`)
        setIsbn(codigo)
      }
    },
    [onResultado]
  )

  return (
    <div className="via-escanear">
      {!buscando && !mensaje && <Escaner key={intento} onIsbn={buscar} />}
      {buscando && <p className="nota-suave" role="status">Buscando el libro…</p>}
      {mensaje && (
        <div className="alerta">
          <p>{mensaje}</p>
          <div className="fila-botones">
            <button className="btn" onClick={() => { setMensaje(''); setIntento((i) => i + 1) }}>Escanear otro</button>
            <button className="btn btn-primario" onClick={() => onResultado(null, isbn)}>Llenar a mano</button>
          </div>
        </div>
      )}
      <form
        className="isbn-manual"
        onSubmit={(e) => {
          e.preventDefault()
          if (esIsbn(isbn)) buscar(limpiarIsbn(isbn))
        }}
      >
        <label className="campo">
          <span>O escribe el ISBN</span>
          <input inputMode="numeric" placeholder="9788437604947" value={isbn} onChange={(e) => setIsbn(e.target.value)} />
        </label>
        <button className="btn" type="submit" disabled={!esIsbn(isbn)}>Buscar</button>
      </form>
      {isbn.length >= 10 && !esIsbn(isbn) && <p className="error-campo">Ese ISBN no es válido. Revisa que estén los 10 o 13 dígitos.</p>}
    </div>
  )
}

function ViaBuscar({ onResultado }: { onResultado: (r: Resultado) => void }) {
  const [q, setQ] = useState('')
  const [resultados, setResultados] = useState<Resultado[] | null>(null)
  const [buscando, setBuscando] = useState(false)
  const [error, setError] = useState('')
  const ultima = useRef(0)
  const entrada = useRef<HTMLInputElement>(null)

  useEffect(() => entrada.current?.focus(), [])

  useEffect(() => {
    const t = q.trim()
    if (t.length < 3) {
      setResultados(null)
      return
    }
    const id = ++ultima.current
    const timer = setTimeout(async () => {
      setBuscando(true)
      setError('')
      try {
        const r = await buscarTexto(t)
        if (id === ultima.current) setResultados(r)
      } catch {
        if (id === ultima.current) setError('No hubo respuesta de las bibliotecas en línea. Revisa tu conexión e intenta otra vez.')
      } finally {
        if (id === ultima.current) setBuscando(false)
      }
    }, 450)
    return () => clearTimeout(timer)
  }, [q])

  return (
    <div className="via-buscar">
      <label className="buscador grande">
        <Icono nombre="buscar" />
        <span className="sr-only">Título, autor o ISBN</span>
        <input ref={entrada} type="search" placeholder="Título, autor o ISBN" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {buscando && <p className="nota-suave" role="status">Buscando en Google Books y Open Library…</p>}
      {error && <p className="error-campo">{error}</p>}
      {resultados && !buscando && resultados.length === 0 && (
        <p className="nota-suave">Nada con "{q}". Prueba solo con el apellido del autor, o escríbelo tú.</p>
      )}
      {resultados && resultados.length > 0 && (
        <ul className="resultados">
          {resultados.map((r) => (
            <li key={r.clave}>
              <button className="resultado" onClick={() => onResultado(r)}>
                {r.portadaUrl ? (
                  <img src={r.portadaUrl} alt="" loading="lazy" className="resultado-portada" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
                ) : (
                  <span className="resultado-portada resultado-sin" />
                )}
                <span className="resultado-texto">
                  <b>{r.titulo}</b>
                  <span>{r.autores.join(', ') || 'Autor desconocido'}</span>
                  <span className="resultado-meta">
                    {[r.anio, r.paginas && `${r.paginas} páginas`, r.editorial, r.idioma === 'es' ? 'Español' : r.idioma?.toUpperCase()].filter(Boolean).join(', ')}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
