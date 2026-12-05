import { useRef, useState, type CSSProperties } from 'react'
import type { Libro, Nota, Tema } from '../lib/types'
import { useBiblioteca } from '../lib/store'
import { Decoracion, HITOS } from './Decoraciones'
import { Icono } from './Icono'

const TEMAS: { id: Tema; nombre: string; descripcion: string; pared: string; madera: string; lomos: string[] }[] = [
  { id: 'nocturno', nombre: 'Rincón nocturno', descripcion: 'Pared azul tinta y una lámpara cálida.', pared: '#1f2640', madera: '#6a4630', lomos: ['#c9714f', '#f0c47a', '#8fa98b', '#7d8fc4', '#7a2e2e'] },
  { id: 'clasica', nombre: 'Biblioteca clásica', descripcion: 'Verde botella, caoba y letras doradas.', pared: '#1f3529', madera: '#4d2819', lomos: ['#7a2e2e', '#2f4a5f', '#3f5c48', '#56463a', '#a8452f'] },
  { id: 'nordica', nombre: 'Nórdica', descripcion: 'Roble claro, luz de mañana, mucho aire.', pared: '#dfe4dd', madera: '#c9aa7f', lomos: ['#e3d3b8', '#8fa98b', '#3d5a8a', '#b07a8c', '#d8a24a'] },
  { id: 'rosa', nombre: 'Rosita', descripcion: 'Pared con corazones, sillón de terciopelo y lucecitas.', pared: '#f7d9e1', madera: '#f3e9e4', lomos: ['#f29bb5', '#c4789a', '#e8d4ff', '#fde6ee', '#e0567f'] },
  { id: 'cuaderno', nombre: 'Cuaderno', descripcion: 'Dibujada a mano, con contornos y colores planos.', pared: '#fbfaf4', madera: '#ef8a62', lomos: ['#f2cc5c', '#81b29a', '#3d85c6', '#f4a3b5', '#9b72cf'] }
]

export function Ajustes() {
  const { tema, setTema, libros, notas, repo, sesion, nubeDisponible, enviarEnlace, cerrarSesion, subirLocalesANube, importar, cargarEjemplos, avisar } = useBiblioteca()
  const [email, setEmail] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [errorEmail, setErrorEmail] = useState('')
  const archivo = useRef<HTMLInputElement>(null)
  const leidos = libros.filter((l) => l.estado === 'leido').length

  const exportar = () => {
    const blob = new Blob([JSON.stringify({ app: 'anaquel', version: 1, exportado: new Date().toISOString(), libros, notas }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `anaquel-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <main className="ajustes">
      <section>
        <h2>Cómo se ve tu cuarto</h2>
        <div className="temas" role="radiogroup" aria-label="Tema">
          {TEMAS.map((t) => (
            <button key={t.id} role="radio" aria-checked={tema === t.id} className="tema-op" onClick={() => setTema(t.id)}>
              <span className={`tema-mini tema-mini-${t.id}`} style={{ '--p': t.pared, '--m': t.madera } as CSSProperties} aria-hidden="true">
                {t.lomos.map((c, i) => (
                  <i key={c} style={{ background: c, height: `${58 + ((i * 17) % 26)}%`, width: `${9 + ((i * 5) % 6)}%` }} />
                ))}
              </span>
              <b>{t.nombre}</b>
              <span>{t.descripcion}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2>Tu cuenta</h2>
        {!nubeDisponible ? (
          <p className="nota-suave">
            Estás en modo local: todo se guarda en este navegador. Para tener tu biblioteca en el celular y en el computador,
            conecta Supabase siguiendo el README del proyecto.
          </p>
        ) : sesion ? (
          <div className="cuenta">
            <p>
              <Icono nombre="nube" /> Sincronizando con <b>{sesion.user.email}</b>. Tus libros están en la nube.
            </p>
            <div className="fila-botones">
              <button
                className="btn"
                onClick={async () => {
                  const n = await subirLocalesANube()
                  avisar(n ? `Subí ${n} libros de este navegador a tu cuenta` : 'No había libros guardados solo en este navegador')
                }}
              >
                <Icono nombre="subir" /> Subir libros de este navegador
              </button>
              <button className="btn btn-texto" onClick={cerrarSesion}>Cerrar sesión</button>
            </div>
          </div>
        ) : enviado ? (
          <p className="nota-suave">Te envié un enlace a {email}. Ábrelo desde este dispositivo para entrar.</p>
        ) : (
          <form
            className="entrar"
            onSubmit={async (e) => {
              e.preventDefault()
              setErrorEmail('')
              if (!/^\S+@\S+\.\S+$/.test(email)) return setErrorEmail('Escribe un correo válido, como nombre@correo.com')
              try {
                await enviarEnlace(email)
                setEnviado(true)
              } catch (err: any) {
                setErrorEmail(err.message)
              }
            }}
          >
            <p className="nota-suave">Entra con tu correo para guardar la biblioteca en la nube y verla desde cualquier dispositivo. Sin contraseñas: te llega un enlace.</p>
            <label className="campo">
              <span>Correo</span>
              <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErrorEmail('') }} placeholder="nombre@correo.com" autoComplete="email" />
            </label>
            {errorEmail && <p className="error-campo">{errorEmail}</p>}
            <button className="btn btn-primario" type="submit">Enviarme el enlace</button>
          </form>
        )}
        <p className="nota-suave modo-repo">Guardando en: {repo.tipo === 'nube' ? 'la nube (Supabase)' : 'este navegador'}</p>
      </section>

      <section>
        <h2>Lo que se va ganando la estantería</h2>
        <p className="nota-suave">Llevas {leidos} {leidos === 1 ? 'libro leído' : 'libros leídos'}. Cada objeto aparece solo en tu estantería al llegar a su número.</p>
        <ul className="hitos">
          {HITOS.map((h) => {
            const tiene = leidos >= h.libros
            return (
              <li key={h.id} className={tiene ? 'hito hito-tiene' : 'hito'}>
                <span className="hito-dibujo"><Decoracion id={h.id} /></span>
                <b>{h.nombre}</b>
                <span>{tiene ? 'Ya está en tu estantería' : `Al leer ${h.libros} ${h.libros === 1 ? 'libro' : 'libros'}, te faltan ${h.libros - leidos}`}</span>
              </li>
            )
          })}
        </ul>
      </section>

      <section>
        <h2>Tus datos</h2>
        <p className="nota-suave">Descarga una copia de toda tu biblioteca con reseñas y notas, o restaura una copia anterior.</p>
        <div className="fila-botones">
          {!import.meta.env.VITE_DEMO && <button className="btn" onClick={exportar}><Icono nombre="bajar" /> Descargar copia</button>}
          <button className="btn" onClick={() => archivo.current?.click()}><Icono nombre="subir" /> Restaurar copia</button>
          {libros.length === 0 && <button className="btn" onClick={cargarEjemplos}>Cargar libros de ejemplo</button>}
          <input
            ref={archivo}
            type="file"
            accept="application/json"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              try {
                const datos = JSON.parse(await f.text()) as { libros: Libro[]; notas: Nota[] }
                if (!Array.isArray(datos.libros)) throw new Error('El archivo no tiene libros de Anaquel')
                await importar({ libros: datos.libros, notas: datos.notas ?? [] })
                avisar(`Restauré ${datos.libros.length} libros`)
              } catch (err: any) {
                avisar(`No pude leer ese archivo: ${err.message}`)
              }
            }}
          />
        </div>
      </section>
    </main>
  )
}
