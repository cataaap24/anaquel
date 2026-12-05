import { useEffect, useRef, useState, type PointerEvent as PE } from 'react'
import type { FuenteLomo, Libro, Lomo as TLomo, ModoLomo, Textura } from '../lib/types'
import { PALETA_LOMOS, colorDePortada, colorPorTitulo, textoPara } from '../lib/color'
import { Lomo, Portada, medidas } from './Lomo'
import { Icono } from './Icono'

const MODOS: { id: ModoLomo; nombre: string; ayuda: string }[] = [
  { id: 'auto', nombre: 'Con el color de la portada', ayuda: 'Anaquel saca el color dominante de la portada y el grosor sale de las páginas.' },
  { id: 'foto', nombre: 'Foto del lomo real', ayuda: 'Tómale una foto al lomo de tu libro y ajústala al marco.' },
  { id: 'personalizado', nombre: 'Diseño propio', ayuda: 'Elige color, material y letra.' }
]

const TEXTURAS: { id: Textura; nombre: string }[] = [
  { id: 'tela', nombre: 'Tela' },
  { id: 'cuero', nombre: 'Cuero' },
  { id: 'papel', nombre: 'Papel' },
  { id: 'lisa', nombre: 'Lisa' }
]

const FUENTES: { id: FuenteLomo; nombre: string }[] = [
  { id: 'serif', nombre: 'Libro' },
  { id: 'clasica', nombre: 'Clásica' },
  { id: 'sans', nombre: 'Moderna' },
  { id: 'mano', nombre: 'A mano' }
]

interface Props {
  libro: Libro
  onCambio: (lomo: TLomo) => void
  /** Foto recortada lista para subir cuando se guarde el libro */
  onFoto: (foto: Blob, vistaPrevia: string) => void
}

export function DisenadorLomo({ libro, onCambio, onFoto }: Props) {
  const L = libro.lomo
  const [sugerido, setSugerido] = useState<string | null>(null)
  const [fotoCruda, setFotoCruda] = useState<string | null>(null)
  const [leyendo, setLeyendo] = useState(false)

  // Leer el color de la portada una vez que se conoce
  useEffect(() => {
    let vivo = true
    if (!libro.portadaUrl) return setSugerido(null)
    setLeyendo(true)
    colorDePortada(libro.portadaUrl).then((c) => {
      if (!vivo) return
      setLeyendo(false)
      setSugerido(c)
      if (c && L.modo === 'auto' && L.color !== c) onCambio({ ...L, color: c, colorTexto: textoPara(c) })
    })
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libro.portadaUrl])

  const cambiar = (parcial: Partial<TLomo>) => {
    const siguiente = { ...L, ...parcial }
    if (parcial.color && !parcial.colorTexto) siguiente.colorTexto = textoPara(parcial.color)
    onCambio(siguiente)
  }

  const elegirModo = (modo: ModoLomo) => {
    if (modo === 'auto') cambiar({ modo, color: sugerido ?? colorPorTitulo(libro.titulo), textura: 'tela' })
    else cambiar({ modo })
  }

  return (
    <div className="disenador">
      <div className="disenador-vista" aria-label="Vista previa del lomo">
        <div className="disenador-escena">
          <Lomo libro={libro} escala={1.25} />
          <Portada libro={libro} className="disenador-portada" />
        </div>
        <div className="disenador-tabla" />
      </div>

      <div className="disenador-opciones">
        <div className="modos" role="radiogroup" aria-label="Cómo se ve el lomo">
          {MODOS.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={L.modo === m.id}
              className="modo"
              onClick={() => elegirModo(m.id)}
            >
              <b>{m.nombre}</b>
              <span>{m.ayuda}</span>
            </button>
          ))}
        </div>

        {L.modo === 'auto' && (
          <p className="nota-suave">
            {leyendo && 'Leyendo los colores de la portada…'}
            {!leyendo && sugerido && 'Listo: el lomo usa el color principal de la portada.'}
            {!leyendo && !sugerido && libro.portadaUrl && 'Esta portada no deja leer sus colores, así que elegí uno a partir del título. Puedes cambiarlo en Diseño propio.'}
            {!leyendo && !libro.portadaUrl && 'Sin portada todavía: el color sale del título.'}
          </p>
        )}

        {L.modo === 'foto' && (
          <div className="foto-lomo">
            {fotoCruda ? (
              <Recortador
                src={fotoCruda}
                proporcion={medidas(libro).ancho / medidas(libro).alto}
                onListo={(blob, url) => {
                  setFotoCruda(null)
                  onFoto(blob, url)
                  cambiar({ modo: 'foto', fotoUrl: url })
                }}
                onCancelar={() => setFotoCruda(null)}
              />
            ) : (
              <label className="btn">
                <Icono nombre="camara" /> {L.fotoUrl ? 'Tomar otra foto' : 'Tomar o subir foto'}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) setFotoCruda(URL.createObjectURL(f))
                    e.target.value = ''
                  }}
                />
              </label>
            )}
          </div>
        )}

        {L.modo === 'personalizado' && (
          <div className="personalizar">
            <fieldset>
              <legend>Color</legend>
              <div className="muestras">
                {(sugerido ? [sugerido, ...PALETA_LOMOS] : PALETA_LOMOS).map((c, i) => (
                  <button
                    key={c + i}
                    type="button"
                    className="muestra"
                    style={{ background: c }}
                    aria-label={i === 0 && sugerido ? 'Color de la portada' : `Color ${c}`}
                    aria-pressed={L.color === c}
                    onClick={() => cambiar({ color: c })}
                  />
                ))}
                <label className="muestra muestra-libre" title="Otro color">
                  <span className="sr-only">Otro color</span>
                  <input type="color" value={L.color} onChange={(e) => cambiar({ color: e.target.value })} />
                </label>
              </div>
            </fieldset>
            <fieldset>
              <legend>Material</legend>
              <div className="chips">
                {TEXTURAS.map((t) => (
                  <button key={t.id} type="button" className="chip" aria-pressed={L.textura === t.id} onClick={() => cambiar({ textura: t.id })}>
                    {t.nombre}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Letra</legend>
              <div className="chips">
                {FUENTES.map((f) => (
                  <button key={f.id} type="button" className={`chip fuente-${f.id}`} aria-pressed={L.fuente === f.id} onClick={() => cambiar({ fuente: f.id })}>
                    {f.nombre}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Color de la letra</legend>
              <div className="chips">
                <button type="button" className="chip" aria-pressed={L.colorTexto === textoPara(L.color)} onClick={() => cambiar({ colorTexto: textoPara(L.color) })}>Automático</button>
                <button type="button" className="chip" aria-pressed={L.colorTexto === '#d9b45a'} onClick={() => cambiar({ colorTexto: '#d9b45a' })}>Dorado</button>
                <button type="button" className="chip" aria-pressed={L.colorTexto === '#f6f1e6'} onClick={() => cambiar({ colorTexto: '#f6f1e6' })}>Claro</button>
                <button type="button" className="chip" aria-pressed={L.colorTexto === '#221d1a'} onClick={() => cambiar({ colorTexto: '#221d1a' })}>Oscuro</button>
              </div>
            </fieldset>
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- Recortar la foto al marco del lomo ---------- */

function Recortador({ src, proporcion, onListo, onCancelar }: {
  src: string
  proporcion: number
  onListo: (b: Blob, url: string) => void
  onCancelar: () => void
}) {
  const ALTO = 300
  const ANCHO_CAJA = 300
  const altoMarco = ALTO - 30
  const anchoMarco = Math.max(28, Math.round(altoMarco * proporcion))
  const img = useRef<HTMLImageElement>(null)
  const [nat, setNat] = useState({ w: 1, h: 1 })
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [giro, setGiro] = useState(0)
  const arrastre = useRef<{ x: number; y: number; px: number; py: number } | null>(null)

  const girada = giro % 180 !== 0
  const base = altoMarco / (girada ? nat.w : nat.h)
  const escala = base * zoom

  const abajo = (e: PE) => {
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
    arrastre.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y }
  }
  const mover = (e: PE) => {
    const a = arrastre.current
    if (!a) return
    setPos({ x: a.px + e.clientX - a.x, y: a.py + e.clientY - a.y })
  }

  const exportar = () => {
    const k = 3
    const c = document.createElement('canvas')
    c.width = anchoMarco * k
    c.height = altoMarco * k
    const ctx = c.getContext('2d')!
    ctx.translate(c.width / 2, c.height / 2)
    ctx.scale(k, k)
    ctx.translate(pos.x, pos.y)
    ctx.rotate((giro * Math.PI) / 180)
    ctx.scale(escala, escala)
    ctx.drawImage(img.current!, -nat.w / 2, -nat.h / 2)
    c.toBlob((b) => b && onListo(b, c.toDataURL('image/jpeg', 0.85)), 'image/jpeg', 0.85)
  }

  return (
    <div className="recortador">
      <div
        className="recorte-caja"
        style={{ width: ANCHO_CAJA, height: ALTO }}
        onPointerDown={abajo}
        onPointerMove={mover}
        onPointerUp={() => (arrastre.current = null)}
      >
        <img
          ref={img}
          src={src}
          alt="Foto del lomo"
          draggable={false}
          onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: nat.w,
            height: nat.h,
            maxWidth: 'none',
            marginLeft: -nat.w / 2,
            marginTop: -nat.h / 2,
            transform: `translate(${pos.x}px, ${pos.y}px) rotate(${giro}deg) scale(${escala})`
          }}
        />
        <div className="recorte-marco" style={{ width: anchoMarco, height: altoMarco }} />
      </div>
      <p className="nota-suave">Arrastra la foto hasta que el lomo quede dentro del marco.</p>
      <div className="recorte-controles">
        <label className="campo recorte-zoom">
          <span>Acercar</span>
          <input type="range" min={0.5} max={4} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
        </label>
        <button type="button" className="btn btn-icono" aria-label="Girar foto" onClick={() => setGiro((g) => (g + 90) % 360)}>
          <Icono nombre="girar" />
        </button>
      </div>
      <div className="recorte-acciones">
        <button type="button" className="btn btn-texto" onClick={onCancelar}>Cancelar</button>
        <button type="button" className="btn btn-primario" onClick={exportar}>Usar esta foto</button>
      </div>
    </div>
  )
}
