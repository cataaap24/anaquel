import { useEffect, useRef, useState } from 'react'
import { esIsbn, limpiarIsbn } from '../lib/catalogo'

/**
 * Lee el código de barras del libro con la cámara trasera.
 * Usa el detector nativo del navegador cuando existe (Chrome en Android)
 * y si no, la librería ZXing, que funciona en el resto.
 */
export function Escaner({ onIsbn }: { onIsbn: (isbn: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [estado, setEstado] = useState<'iniciando' | 'buscando' | 'error'>('iniciando')
  const [error, setError] = useState('')
  const listo = useRef(false)

  useEffect(() => {
    let detener = () => {}
    let vivo = true

    const encontrado = (texto: string) => {
      const isbn = limpiarIsbn(texto)
      if (listo.current || !esIsbn(isbn)) return
      listo.current = true
      navigator.vibrate?.(60)
      detener()
      onIsbn(isbn)
    }

    async function iniciar() {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Este navegador no deja usar la cámara. Ábrelo desde una conexión segura (https) o escribe el ISBN abajo.')
      }
      const Detector = (window as any).BarcodeDetector
      if (Detector) {
        const formatos: string[] = await Detector.getSupportedFormats?.().catch(() => []) ?? []
        if (formatos.includes('ean_13')) {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
          if (!vivo) return stream.getTracks().forEach((t) => t.stop())
          const v = video.current!
          v.srcObject = stream
          await v.play()
          const detector = new Detector({ formats: ['ean_13', 'ean_8', 'upc_a'] })
          let timer = 0
          const ciclo = async () => {
            if (!vivo || listo.current) return
            try {
              const codigos = await detector.detect(v)
              for (const c of codigos) encontrado(c.rawValue)
            } catch {
              /* cuadro sin código */
            }
            timer = window.setTimeout(ciclo, 220)
          }
          detener = () => {
            clearTimeout(timer)
            stream.getTracks().forEach((t) => t.stop())
          }
          setEstado('buscando')
          ciclo()
          return
        }
      }
      const { BrowserMultiFormatReader } = await import('@zxing/browser')
      const lector = new BrowserMultiFormatReader()
      const controles = await lector.decodeFromConstraints(
        { video: { facingMode: 'environment' }, audio: false },
        video.current!,
        (resultado) => {
          if (resultado) encontrado(resultado.getText())
        }
      )
      if (!vivo) return controles.stop()
      detener = () => controles.stop()
      setEstado('buscando')
    }

    iniciar().catch((e: any) => {
      if (!vivo) return
      setEstado('error')
      setError(
        e?.name === 'NotAllowedError'
          ? 'Para escanear necesito permiso para usar la cámara. Puedes darlo en la barra de direcciones, o escribir el ISBN abajo.'
          : e?.name === 'NotFoundError'
            ? 'No encontré una cámara en este dispositivo. Escribe el ISBN abajo.'
            : e?.message ?? 'No se pudo abrir la cámara.'
      )
    })

    return () => {
      vivo = false
      detener()
    }
  }, [onIsbn])

  return (
    <div className="escaner">
      <video ref={video} muted playsInline className="escaner-video" />
      {estado !== 'error' && (
        <div className="escaner-marco" aria-hidden="true">
          <span className="escaner-linea" />
        </div>
      )}
      <p className="escaner-ayuda" role="status">
        {estado === 'iniciando' && 'Abriendo la cámara…'}
        {estado === 'buscando' && 'Apunta al código de barras de la contraportada'}
        {estado === 'error' && error}
      </p>
    </div>
  )
}
