import { useMemo, useState, type CSSProperties } from 'react'
import type { Libro } from '../lib/types'
import { useBiblioteca } from '../lib/store'
import { MESES_CORTOS, autoresTexto } from '../lib/util'
import { Portada, medidas } from './Lomo'

const anioDe = (iso?: string | null) => (iso ? Number(iso.slice(0, 4)) : null)
const num = (n: number) => n.toLocaleString('es-CO')

function masFrecuente(lista: string[]): [string, number] | null {
  const c = new Map<string, number>()
  for (const x of lista) c.set(x, (c.get(x) ?? 0) + 1)
  let mejor: [string, number] | null = null
  for (const e of c) if (!mejor || e[1] > mejor[1]) mejor = e
  return mejor
}

export function MiAnio() {
  const { libros, notas, setVista } = useBiblioteca()
  const anios = useMemo(() => {
    const s = new Set<number>([new Date().getFullYear()])
    for (const l of libros) if (l.estado === 'leido' && anioDe(l.fin)) s.add(anioDe(l.fin)!)
    return [...s].sort((a, b) => b - a)
  }, [libros])
  const [anio, setAnio] = useState(anios[0])

  const leidos = libros
    .filter((l) => l.estado === 'leido' && anioDe(l.fin) === anio)
    .sort((a, b) => (a.fin ?? '').localeCompare(b.fin ?? ''))

  const paginas = leidos.reduce((s, l) => s + (l.paginas ?? 0), 0)
  const altura = leidos.reduce((s, l) => s + 0.3 + (l.paginas ?? 250) * 0.0073, 0)
  const genero = masFrecuente(leidos.flatMap((l) => l.generos))
  const autor = masFrecuente(leidos.flatMap((l) => l.autores))
  const largo = [...leidos].sort((a, b) => (b.paginas ?? 0) - (a.paginas ?? 0))[0]
  const rapido = leidos
    .filter((l) => l.inicio && l.fin && l.paginas)
    .map((l) => ({ l, dias: Math.max(1, (new Date(l.fin!).getTime() - new Date(l.inicio!).getTime()) / 86400000) }))
    .sort((a, b) => b.l.paginas! / b.dias - a.l.paginas! / a.dias)[0]
  const mejores = [...leidos].filter((l) => l.calificacion).sort((a, b) => b.calificacion! - a.calificacion!).slice(0, 3)
  const calificados = leidos.filter((l) => l.calificacion)
  const promedio = calificados.length ? calificados.reduce((s, l) => s + l.calificacion!, 0) / calificados.length : 0
  const idsAnio = new Set(leidos.map((l) => l.id))
  const notasAnio = notas.filter((n) => idsAnio.has(n.libroId))
  const citas = notasAnio.filter((n) => n.tipo === 'cita')
  const cita = citas[Math.floor((anio * 7) % Math.max(citas.length, 1))]
  const abandonados = libros.filter((l) => l.estado === 'abandonado' && anioDe(l.inicio) === anio).length
  const porMes = MESES_CORTOS.map((_, m) => leidos.filter((l) => Number(l.fin!.slice(5, 7)) === m + 1))
  const mesTop = porMes.reduce((mi, lista, i) => (lista.length > porMes[mi].length ? i : mi), 0)

  return (
    <main className="mi-anio">
      <header className="anio-cabeza">
        <div className="anio-selector" role="tablist" aria-label="Año">
          {anios.map((a) => (
            <button key={a} role="tab" aria-selected={a === anio} onClick={() => setAnio(a)}>{a}</button>
          ))}
        </div>
      </header>

      {leidos.length === 0 ? (
        <section className="anio-vacio">
          <h1>En {anio} todavía no has terminado ningún libro.</h1>
          <p>Cuando marques un libro como leído con fecha de este año, aquí aparece tu resumen.</p>
          <button className="btn btn-primario" onClick={() => setVista('estanteria')}>Ir a la estantería</button>
        </section>
      ) : (
        <>
          <section className="anio-portada">
            <div className="torre" aria-hidden="true">
              {[...leidos].reverse().map((l, i) => (
                <TorreLibro key={l.id} libro={l} i={i} />
              ))}
            </div>
            <div className="anio-frase">
              <h1>
                En {anio} leíste {leidos.length === 1 ? 'un libro' : `${leidos.length} libros`}
                {paginas > 0 && <> y {num(paginas)} páginas</>}.
              </h1>
              <p className="anio-sub">
                Apilados uno sobre otro miden {altura >= 100 ? `${num(Math.round(altura) / 100)} metros` : `${Math.round(altura)} centímetros`}.
                {leidos.length >= 2 && ` Eso es un libro cada ${Math.round(365 / leidos.length)} días, más o menos.`}
              </p>
            </div>
          </section>

          <section className="anio-meses" aria-label="Libros terminados por mes">
            <h2>Mes a mes</h2>
            <div className="meses">
              {porMes.map((lista, m) => (
                <div key={m} className={`mes ${m === mesTop && lista.length ? 'mes-top' : ''}`}>
                  <div className="mes-pila">
                    {lista.map((l) => (
                      <span
                        key={l.id}
                        className="mes-libro"
                        title={l.titulo}
                        style={{ '--c': l.lomo.color, height: Math.max(12, medidas(l).ancho * 0.75), width: `${60 + (medidas(l).alto - 146) * 0.6}%` } as CSSProperties}
                      />
                    ))}
                  </div>
                  <span className="mes-nombre">{MESES_CORTOS[m]}</span>
                  <span className="mes-num">{lista.length || ''}</span>
                </div>
              ))}
            </div>
            {porMes[mesTop].length > 1 && (
              <p className="nota-suave">Tu mes más lector fue {['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][mesTop]}, con {porMes[mesTop].length} libros.</p>
            )}
          </section>

          <section className="anio-datos">
            {genero && (
              <Dato titulo="Lo que más leíste">
                {genero[0]}, en {genero[1] === 1 ? 'un libro' : `${genero[1]} libros`}.
              </Dato>
            )}
            {autor && autor[1] > 1 && (
              <Dato titulo="Volviste una y otra vez a">
                {autor[0]}, {autor[1]} veces.
              </Dato>
            )}
            {largo?.paginas && (
              <Dato titulo="El más largo">
                <i>{largo.titulo}</i>, {num(largo.paginas)} páginas.
              </Dato>
            )}
            {rapido && (
              <Dato titulo="El que no pudiste soltar">
                <i>{rapido.l.titulo}</i>: lo terminaste en {Math.round(rapido.dias)} {Math.round(rapido.dias) === 1 ? 'día' : 'días'}, unas {Math.round(rapido.l.paginas! / rapido.dias)} páginas diarias.
              </Dato>
            )}
            {promedio > 0 && (
              <Dato titulo="Tu calificación promedio">
                {promedio.toLocaleString('es', { maximumFractionDigits: 1 })} de 5{promedio >= 4 ? '. Elegiste bien este año.' : '.'}
              </Dato>
            )}
            <Dato titulo="Lo que anotaste">
              {notasAnio.length ? `${notasAnio.length} ${notasAnio.length === 1 ? 'nota' : 'notas'}, de ellas ${citas.length} ${citas.length === 1 ? 'cita' : 'citas'}.` : 'Ninguna nota todavía. Los post-its viven en cada libro.'}
              {abandonados > 0 && ` Y soltaste ${abandonados} ${abandonados === 1 ? 'libro' : 'libros'} sin culpa.`}
            </Dato>
          </section>

          {mejores.length > 0 && (
            <section className="anio-mejores">
              <h2>Tus favoritos de {anio}</h2>
              <ol>
                {mejores.map((l) => (
                  <li key={l.id}>
                    <Portada libro={l} className="mejor-portada" />
                    <b>{l.titulo}</b>
                    <span>{autoresTexto(l.autores)}</span>
                    <span className="mejor-nota">{l.calificacion!.toLocaleString('es')} de 5</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {cita && (
            <section className="anio-cita">
              <blockquote>
                <p>“{cita.texto}”</p>
                <footer>{libros.find((l) => l.id === cita.libroId)?.titulo}</footer>
              </blockquote>
            </section>
          )}
        </>
      )}
    </main>
  )
}

function Dato({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="dato">
      <h3>{titulo}</h3>
      <p>{children}</p>
    </div>
  )
}

function TorreLibro({ libro, i }: { libro: Libro; i: number }) {
  const { alto, ancho } = medidas(libro)
  return (
    <span
      className="torre-libro"
      style={{
        '--c': libro.lomo.color,
        '--ct': libro.lomo.colorTexto,
        width: alto * 1.15,
        height: Math.max(14, ancho * 0.75),
        transform: `translateX(${((i * 37) % 22) - 11}px) rotate(${((i * 13) % 5) - 2}deg)`
      } as CSSProperties}
    >
      {libro.titulo}
    </span>
  )
}
