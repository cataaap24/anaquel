import { useState } from 'react'
import { useBiblioteca } from '../lib/store'
import type { Libro } from '../lib/types'
import { DisenadorLomo } from './DisenadorLomo'
import { Hoja } from './Hoja'

export function CambiarLomo({ libroId }: { libroId: string }) {
  const { libros, setModal, guardarLibro, subirFoto, avisar } = useBiblioteca()
  const original = libros.find((l) => l.id === libroId)
  const [borrador, setBorrador] = useState<Libro | undefined>(original)
  const [foto, setFoto] = useState<Blob | null>(null)
  const [guardando, setGuardando] = useState(false)
  if (!borrador) return null

  const guardar = async () => {
    setGuardando(true)
    try {
      let lomo = borrador.lomo
      if (foto && lomo.modo === 'foto') {
        const { ruta, url } = await subirFoto(borrador.id, foto)
        lomo = { ...lomo, fotoRuta: ruta, fotoUrl: url }
      }
      await guardarLibro({ ...borrador, lomo })
      avisar('Lomo nuevo puesto')
      setModal(null)
    } catch (e: any) {
      avisar(`No se pudo guardar el lomo: ${e.message}`)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <Hoja titulo="Cambiar el lomo" onCerrar={() => setModal(null)} ancha>
      <DisenadorLomo libro={borrador} onCambio={(lomo) => setBorrador((b) => (b ? { ...b, lomo } : b))} onFoto={setFoto} />
      <div className="pie-hoja">
        <button className="btn btn-texto" onClick={() => setModal(null)}>Cancelar</button>
        <button className="btn btn-primario" onClick={guardar} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar lomo'}</button>
      </div>
    </Hoja>
  )
}
