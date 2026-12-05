import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Libro, Nota, Tema } from './types'
import { repoLocal, repoMemoria, repoNube, supabase, type Repo } from './repo'

const DEMO = !!import.meta.env.VITE_DEMO
const memoria = DEMO ? repoMemoria() : null
import { librosDeEjemplo } from './ejemplos'

export type Vista = 'estanteria' | 'anio' | 'ajustes'
export type Modal = null | { tipo: 'agregar'; estado?: Libro['estado'] } | { tipo: 'que-leo' } | { tipo: 'lomo'; libroId: string }

interface Aviso { id: number; texto: string; deshacer?: () => void }

interface Ctx {
  libros: Libro[]
  notas: Nota[]
  cargando: boolean
  repo: Repo
  sesion: Session | null
  nubeDisponible: boolean
  tema: Tema
  setTema: (t: Tema) => void
  vista: Vista
  setVista: (v: Vista) => void
  modal: Modal
  setModal: (m: Modal) => void
  libroAbierto: string | null
  abrirLibro: (id: string | null) => void
  guardarLibro: (l: Libro) => Promise<void>
  actualizar: (id: string, cambios: Partial<Libro>) => Promise<void>
  borrarLibro: (id: string) => Promise<void>
  guardarNota: (n: Nota) => Promise<void>
  borrarNota: (id: string) => Promise<void>
  subirFoto: (libroId: string, foto: Blob) => Promise<{ ruta: string; url: string }>
  cargarEjemplos: () => Promise<void>
  enviarEnlace: (email: string) => Promise<void>
  cerrarSesion: () => Promise<void>
  subirLocalesANube: () => Promise<number>
  importar: (datos: { libros: Libro[]; notas: Nota[] }) => Promise<void>
  avisos: Aviso[]
  avisar: (texto: string, deshacer?: () => void) => void
}

const Contexto = createContext<Ctx | null>(null)

export function useBiblioteca() {
  const c = useContext(Contexto)
  if (!c) throw new Error('useBiblioteca fuera del proveedor')
  return c
}

const temaGuardado = (): Tema => {
  try {
    return (localStorage.getItem('anaquel-tema') as Tema) || 'nocturno'
  } catch {
    return 'nocturno'
  }
}

export function ProveedorBiblioteca({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null>(null)
  const [libros, setLibros] = useState<Libro[]>([])
  const [notas, setNotas] = useState<Nota[]>([])
  const [cargando, setCargando] = useState(true)
  const [tema, setTemaState] = useState<Tema>(temaGuardado)
  const [vista, setVista] = useState<Vista>('estanteria')
  const [modal, setModal] = useState<Modal>(null)
  const [libroAbierto, abrirLibro] = useState<string | null>(null)
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const contador = useRef(0)

  const repo = useMemo<Repo>(
    () => memoria ?? (supabase && sesion ? repoNube(supabase, sesion.user.id) : repoLocal),
    [sesion]
  )

  const avisar = useCallback((texto: string, deshacer?: () => void) => {
    const id = ++contador.current
    setAvisos((a) => [...a.slice(-2), { id, texto, deshacer }])
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), deshacer ? 6000 : 3500)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.tema = tema
    try {
      localStorage.setItem('anaquel-tema', tema)
    } catch {
      /* almacenamiento no disponible */
    }
  }, [tema])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let vivo = true
    setCargando(true)
    Promise.all([repo.listarLibros(), repo.listarNotas()])
      .then(async ([l, n]) => {
        if (!vivo) return
        if (DEMO && l.length === 0) {
          const ej = librosDeEjemplo()
          for (const x of ej.libros) await repo.guardarLibro(x)
          for (const x of ej.notas) await repo.guardarNota(x)
          l = ej.libros
          n = ej.notas
        }
        setLibros(l)
        setNotas(n)
      })
      .catch((e) => avisar(`No se pudo cargar la biblioteca: ${e.message}`))
      .finally(() => vivo && setCargando(false))
    return () => {
      vivo = false
    }
  }, [repo, avisar])

  const guardarLibro = useCallback(
    async (l: Libro) => {
      const conFecha = { ...l, actualizado: new Date().toISOString() }
      setLibros((ls) => (ls.some((x) => x.id === l.id) ? ls.map((x) => (x.id === l.id ? conFecha : x)) : [...ls, conFecha]))
      try {
        await repo.guardarLibro(conFecha)
      } catch (e: any) {
        avisar(`No se guardó "${l.titulo}": ${e.message}`)
      }
    },
    [repo, avisar]
  )

  const librosRef = useRef(libros)
  librosRef.current = libros

  const actualizar = useCallback(
    async (id: string, cambios: Partial<Libro>) => {
      const actual = librosRef.current.find((l) => l.id === id)
      if (!actual) return
      await guardarLibro({ ...actual, ...cambios })
    },
    [guardarLibro]
  )

  const guardarNota = useCallback(
    async (n: Nota) => {
      setNotas((ns) => (ns.some((x) => x.id === n.id) ? ns.map((x) => (x.id === n.id ? n : x)) : [...ns, n]))
      try {
        await repo.guardarNota(n)
      } catch (e: any) {
        avisar(`No se guardó la nota: ${e.message}`)
      }
    },
    [repo, avisar]
  )

  const borrarNota = useCallback(
    async (id: string) => {
      const nota = notas.find((n) => n.id === id)
      setNotas((ns) => ns.filter((n) => n.id !== id))
      await repo.borrarNota(id).catch((e) => avisar(e.message))
      if (nota) avisar('Nota borrada', () => guardarNota(nota))
    },
    [repo, notas, avisar, guardarNota]
  )

  const borrarLibro = useCallback(
    async (id: string) => {
      const libro = librosRef.current.find((l) => l.id === id)
      const susNotas = notas.filter((n) => n.libroId === id)
      setLibros((ls) => ls.filter((l) => l.id !== id))
      setNotas((ns) => ns.filter((n) => n.libroId !== id))
      abrirLibro(null)
      await repo.borrarLibro(id).catch((e) => avisar(e.message))
      if (libro)
        avisar(`Sacaste "${libro.titulo}" de tu biblioteca`, async () => {
          await guardarLibro(libro)
          for (const n of susNotas) await guardarNota(n)
        })
    },
    [repo, notas, avisar, guardarLibro, guardarNota]
  )

  const importar = useCallback(
    async (datos: { libros: Libro[]; notas: Nota[] }) => {
      for (const l of datos.libros) await repo.guardarLibro(l)
      for (const n of datos.notas) await repo.guardarNota(n)
      setLibros(await repo.listarLibros())
      setNotas(await repo.listarNotas())
    },
    [repo]
  )

  const cargarEjemplos = useCallback(() => importar(librosDeEjemplo()), [importar])

  const enviarEnlace = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Falta configurar Supabase')
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + import.meta.env.BASE_URL } })
    if (error) throw new Error(error.message)
  }, [])

  const cerrarSesion = useCallback(async () => {
    await supabase?.auth.signOut()
  }, [])

  const subirLocalesANube = useCallback(async () => {
    if (repo.tipo !== 'nube') return 0
    const locales = await repoLocal.listarLibros()
    const notasLocales = await repoLocal.listarNotas()
    for (const l of locales) {
      let lomo = l.lomo
      if (lomo.fotoRuta?.startsWith('data:')) {
        const blob = await (await fetch(lomo.fotoRuta)).blob()
        const { ruta } = await repo.subirFotoLomo(l.id, blob)
        lomo = { ...lomo, fotoRuta: ruta }
      }
      await repo.guardarLibro({ ...l, lomo })
    }
    for (const n of notasLocales) await repo.guardarNota(n)
    setLibros(await repo.listarLibros())
    setNotas(await repo.listarNotas())
    return locales.length
  }, [repo])

  const valor: Ctx = {
    libros, notas, cargando, repo, sesion, nubeDisponible: !!supabase,
    tema, setTema: setTemaState, vista, setVista, modal, setModal, libroAbierto, abrirLibro,
    guardarLibro, actualizar, borrarLibro, guardarNota, borrarNota,
    subirFoto: (id, foto) => repo.subirFotoLomo(id, foto),
    cargarEjemplos, enviarEnlace, cerrarSesion, subirLocalesANube, importar, avisos, avisar
  }

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}
