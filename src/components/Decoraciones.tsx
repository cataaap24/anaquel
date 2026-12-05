/** Objetos que aparecen en la estantería a medida que lees más libros. */

export interface Hito {
  id: string
  nombre: string
  libros: number
  ancho: number
}

export const HITOS: Hito[] = [
  { id: 'sujetalibros', nombre: 'Sujetalibros de hierro', libros: 1, ancho: 30 },
  { id: 'planta', nombre: 'Una planta que no se muere', libros: 5, ancho: 58 },
  { id: 'vela', nombre: 'Vela para leer de noche', libros: 10, ancho: 38 },
  { id: 'globo', nombre: 'Globo terráqueo', libros: 20, ancho: 70 },
  { id: 'reloj', nombre: 'Reloj de arena', libros: 35, ancho: 40 },
  { id: 'gato', nombre: 'Un gato dormido', libros: 50, ancho: 92 }
]

export function Decoracion({ id }: { id: string }) {
  const tinta = 'var(--contorno-color)'
  const sw = 'var(--contorno)'
  switch (id) {
    case 'sujetalibros':
      return (
        <svg width="30" height="96" viewBox="0 0 30 96" aria-hidden="true">
          <path d="M4 96V20h8v68h16v8z" fill="#3a3a3f" stroke={tinta} strokeWidth={sw} />
          <circle cx="8" cy="16" r="6" fill="#4a4a50" />
        </svg>
      )
    case 'planta':
      return (
        <svg width="58" height="120" viewBox="0 0 58 120" aria-hidden="true">
          <path d="M29 82C20 60 6 56 4 40c12 4 20 14 25 30M29 82c2-26 12-40 24-48-2 18-12 30-22 44M29 82C26 54 30 30 28 10c8 14 10 40 3 70" fill="#5f8a5a" stroke={tinta} strokeWidth={sw} />
          <path d="M12 82h34l-5 38H17z" fill="#c76a48" stroke={tinta} strokeWidth={sw} />
          <rect x="10" y="80" width="38" height="8" rx="2" fill="#b25c3d" />
        </svg>
      )
    case 'vela':
      return (
        <svg width="38" height="110" viewBox="0 0 38 110" aria-hidden="true" className="deco-vela">
          <ellipse className="llama-halo" cx="19" cy="22" rx="18" ry="22" fill="rgb(255 200 110 / .18)" />
          <path className="llama" d="M19 6c5 8 6 13 0 20-6-7-5-12 0-20z" fill="#ffc86e" />
          <rect x="11" y="30" width="16" height="64" rx="2" fill="#f1e8d6" stroke={tinta} strokeWidth={sw} />
          <rect x="4" y="94" width="30" height="8" rx="3" fill="#8b7355" />
          <rect x="17" y="104" width="4" height="6" fill="#8b7355" />
        </svg>
      )
    case 'globo':
      return (
        <svg width="70" height="130" viewBox="0 0 70 130" aria-hidden="true">
          <circle cx="35" cy="50" r="30" fill="#4f7fa3" stroke={tinta} strokeWidth={sw} />
          <path d="M18 34c8 2 10 10 18 8s6 10 14 10M24 64c6-4 10 2 16 0M46 28c-4 4 0 8 6 6" stroke="#9fc28a" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M8 50a27 27 0 0 0 54 0" stroke="#a8823f" strokeWidth="3" fill="none" />
          <path d="M35 84v30M20 128h30l-5-14H25z" fill="#a8823f" stroke="#a8823f" strokeWidth="3" />
        </svg>
      )
    case 'reloj':
      return (
        <svg width="40" height="100" viewBox="0 0 40 100" aria-hidden="true">
          <rect x="2" y="2" width="36" height="8" rx="2" fill="#6b4a32" />
          <rect x="2" y="90" width="36" height="8" rx="2" fill="#6b4a32" />
          <path d="M8 10c0 22 22 22 22 40S8 68 8 90M32 10c0 22-22 22-22 40s22 18 22 40" fill="rgb(220 235 240 / .35)" stroke="#9fb4ba" strokeWidth="1.5" />
          <path d="M12 86c2-10 14-10 16 0zM16 40h8l-4 8z" fill="#e1bd74" />
        </svg>
      )
    case 'gato':
      return (
        <svg width="92" height="56" viewBox="0 0 92 56" aria-hidden="true">
          <path d="M10 56c-6-20 8-34 34-34 18 0 32 8 36 18 2 6 0 12-2 16z" fill="#3b3b44" stroke={tinta} strokeWidth={sw} />
          <path d="M60 24l6-12 6 14M72 26l8-10 2 16" fill="#3b3b44" stroke={tinta} strokeWidth={sw} />
          <path d="M66 36c2 2 5 2 7 0M76 35c2 2 4 2 5 0" stroke="#f0c47a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M10 52c-8 0-10-8-4-10" stroke="#3b3b44" strokeWidth="6" fill="none" strokeLinecap="round" />
        </svg>
      )
    case 'jarron':
      return (
        <svg width="54" height="120" viewBox="0 0 54 120" aria-hidden="true">
          <path d="M27 50 C20 30 14 14 6 4 M27 50 C30 30 34 16 44 6 M27 50 C26 30 26 18 28 0" stroke="#7d6a4a" strokeWidth="2" fill="none" />
          <circle cx="6" cy="6" r="5" fill="#e8c86a" /><circle cx="44" cy="7" r="5" fill="#d98a6a" /><circle cx="28" cy="3" r="4" fill="#f1e2b8" />
          <path d="M14 62 C14 52 40 52 40 62 C50 80 48 104 40 120 H14 C6 104 4 80 14 62Z" fill="#4f7d8a" stroke={tinta} strokeWidth={sw} />
          <path d="M16 70 C30 74 38 72 42 68" stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none" />
        </svg>
      )
    case 'portarretrato':
      return (
        <svg width="70" height="86" viewBox="0 0 70 86" aria-hidden="true">
          <rect x="2" y="2" width="66" height="82" rx="3" fill="#b8913f" stroke={tinta} strokeWidth={sw} />
          <rect x="10" y="10" width="50" height="66" fill="#f1e8d6" />
          <path d="M10 76 L24 52 L34 64 L44 46 L60 76Z" fill="#7d9c7a" />
          <circle cx="46" cy="26" r="7" fill="#f0c47a" />
        </svg>
      )
    default:
      return null
  }
}
