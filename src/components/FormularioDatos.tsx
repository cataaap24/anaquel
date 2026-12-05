import { useState } from 'react'
import type { Estado, Libro } from '../lib/types'
import { ESTADOS, FORMATOS, GENEROS_SUGERIDOS } from '../lib/types'
import { hoyISO } from '../lib/util'

/** Datos básicos del libro, usados al agregar y al editar. */
export function FormularioDatos({ libro, onCambio, conEstado = true }: {
  libro: Libro
  onCambio: (cambios: Partial<Libro>) => void
  conEstado?: boolean
}) {
  const [nuevoGenero, setNuevoGenero] = useState('')
  const [autoresTxt, setAutoresTxt] = useState(libro.autores.join(', '))
  const alternarGenero = (g: string) =>
    onCambio({ generos: libro.generos.includes(g) ? libro.generos.filter((x) => x !== g) : [...libro.generos, g] })
  const agregarGenero = () => {
    const g = nuevoGenero.trim()
    if (g && !libro.generos.includes(g)) onCambio({ generos: [...libro.generos, g] })
    setNuevoGenero('')
  }
  const sugeridos = [...new Set([...libro.generos, ...GENEROS_SUGERIDOS])]

  const cambiarEstado = (estado: Estado) => {
    const extra: Partial<Libro> = { estado }
    if (estado === 'leido' && !libro.fin) extra.fin = hoyISO()
    if (estado === 'leido') extra.progreso = 100
    if (estado === 'leyendo' && !libro.inicio) extra.inicio = hoyISO()
    onCambio(extra)
  }

  return (
    <div className="form-datos">
      <label className="campo ancho">
        <span>Título</span>
        <input value={libro.titulo} onChange={(e) => onCambio({ titulo: e.target.value })} required />
      </label>
      <label className="campo ancho">
        <span>Autor o autores</span>
        <input
          value={autoresTxt}
          placeholder="Separa con comas si son varios"
          onChange={(e) => {
            setAutoresTxt(e.target.value)
            onCambio({ autores: e.target.value.split(',').map((a) => a.trim()).filter(Boolean) })
          }}
        />
      </label>
      <label className="campo">
        <span>Páginas</span>
        <input inputMode="numeric" value={libro.paginas ?? ''} onChange={(e) => onCambio({ paginas: Number(e.target.value.replace(/\D/g, '')) || null })} />
      </label>
      <label className="campo">
        <span>Año</span>
        <input inputMode="numeric" value={libro.anio ?? ''} onChange={(e) => onCambio({ anio: Number(e.target.value.replace(/\D/g, '')) || null })} />
      </label>
      <label className="campo">
        <span>Editorial</span>
        <input value={libro.editorial ?? ''} onChange={(e) => onCambio({ editorial: e.target.value })} />
      </label>
      <label className="campo">
        <span>ISBN</span>
        <input value={libro.isbn ?? ''} inputMode="numeric" onChange={(e) => onCambio({ isbn: e.target.value })} />
      </label>

      <fieldset className="ancho">
        <legend>Formato</legend>
        <div className="chips">
          {FORMATOS.map((f) => (
            <button key={f.id} type="button" className="chip" aria-pressed={libro.formato === f.id} onClick={() => onCambio({ formato: f.id })}>
              {f.nombre}
            </button>
          ))}
        </div>
      </fieldset>

      {conEstado && (
        <fieldset className="ancho">
          <legend>¿Dónde lo pongo?</legend>
          <div className="estados">
            {ESTADOS.map((e) => (
              <button key={e.id} type="button" className="estado-op" aria-pressed={libro.estado === e.id} onClick={() => cambiarEstado(e.id)}>
                <b>{e.nombre}</b>
                <span>{e.donde}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="ancho">
        <legend>Géneros</legend>
        <div className="chips">
          {sugeridos.map((g) => (
            <button key={g} type="button" className="chip" aria-pressed={libro.generos.includes(g)} onClick={() => alternarGenero(g)}>
              {g}
            </button>
          ))}
        </div>
        <div className="genero-nuevo">
          <input
            className="entrada"
            placeholder="Otro género"
            value={nuevoGenero}
            onChange={(e) => setNuevoGenero(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                agregarGenero()
              }
            }}
          />
          <button className="btn" type="button" onClick={agregarGenero} disabled={!nuevoGenero.trim()}>Agregar</button>
        </div>
      </fieldset>
    </div>
  )
}
