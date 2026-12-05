/* Piezas dibujadas de la habitación. Todo en SVG con las variables del tema,
   así cada tema cambia telas, maderas y pared sin redibujar nada. */
import { useEffect, useState } from 'react'

export type Momento = 'manana' | 'tarde' | 'noche'

export function momentoActual(d = new Date()): Momento {
  const h = d.getHours()
  if (h >= 6 && h < 12) return 'manana'
  if (h >= 12 && h < 18) return 'tarde'
  return 'noche'
}

const T = { stroke: 'var(--trazo)', strokeWidth: 'var(--trazo-w)' } as const

/* ---------- Pared con zócalo de madera ---------- */

export function Pared() {
  const paneles = Array.from({ length: 10 }, (_, i) => i * 160)
  return (
    <>
      <div className="pared" />
      <svg className="zocalo" width="1600" height="200" viewBox="0 0 1600 200" aria-hidden="true">
        <rect x="0" y="14" width="1600" height="170" fill="var(--madera)" />
        {paneles.map((x) => (
          <g key={x}>
            <rect x={x + 18} y="36" width="124" height="118" rx="3" fill="var(--madera-borde)" opacity=".35" />
            <rect x={x + 22} y="40" width="116" height="110" rx="2" fill="var(--madera)" {...T} />
            <rect x={x + 22} y="40" width="116" height="4" fill="var(--madera-luz)" opacity=".7" />
          </g>
        ))}
        <rect x="0" y="0" width="1600" height="16" fill="var(--madera-luz)" {...T} />
        <rect x="0" y="16" width="1600" height="4" fill="var(--madera-borde)" opacity=".5" />
        <rect x="0" y="176" width="1600" height="24" fill="var(--madera-borde)" {...T} />
      </svg>
    </>
  )
}

/* ---------- Piso de tablas en perspectiva ---------- */

export function Piso() {
  const fugaX = 800
  const k = 0.56
  const lineas = Array.from({ length: 41 }, (_, i) => fugaX + (i - 20) * 74)
  const juntas = [24, 58, 104, 166, 248]
  return (
    <svg className="piso" width="1600" height="290" viewBox="0 0 1600 290" aria-hidden="true">
      <defs>
        <linearGradient id="piso-luz" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--piso-2)" />
          <stop offset="1" stopColor="var(--piso-1)" />
        </linearGradient>
      </defs>
      <rect width="1600" height="290" fill="url(#piso-luz)" />
      {lineas.map((x, i) => (
        <line key={i} x1={fugaX + (x - fugaX) * k} y1="0" x2={x} y2="290" stroke="var(--piso-junta)" strokeWidth="1.4" />
      ))}
      {juntas.map((y, j) =>
        lineas.slice(0, -1).map((x, i) => {
          if ((i + j) % 3) return null
          const t = y / 290
          const f = k + (1 - k) * t
          const xa = fugaX + (x - fugaX) * f
          const xb = fugaX + (lineas[i + 1] - fugaX) * f
          return <line key={`${j}-${i}`} x1={xa} y1={y} x2={xb} y2={y} stroke="var(--piso-junta)" strokeWidth="1.2" />
        })
      )}
      <rect width="1600" height="40" fill="url(#sombra-pared)" />
      <defs>
        <linearGradient id="sombra-pared" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".35" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}

/* ---------- Ventana con el cielo de la hora real ---------- */

const ESTRELLAS = Array.from({ length: 34 }, (_, i) => ({
  x: 30 + ((i * 97) % 270),
  y: 30 + ((i * 53) % 190),
  r: i % 5 === 0 ? 1.6 : 1,
  d: (i % 7) * 0.6
}))

export function Ventana({ momento, onClick }: { momento: Momento; onClick: () => void }) {
  const montes = {
    manana: ['#8fb0cf', '#6d93b6', '#56809f'],
    tarde: ['#b97a80', '#8e5466', '#6a3b52'],
    noche: ['#232b4d', '#1a2140', '#121831']
  }[momento]
  return (
    <button className="ventana" onClick={onClick} aria-label="Ventana: cambiar la hora del día">
      <svg width="340" height="420" viewBox="0 0 340 420" aria-hidden="true">
        <defs>
          <linearGradient id="cielo-manana" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5da3df" />
            <stop offset=".7" stopColor="#a9d2f0" />
            <stop offset="1" stopColor="#e6f1f6" />
          </linearGradient>
          <linearGradient id="cielo-tarde" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3d4f8a" />
            <stop offset=".45" stopColor="#c76f7b" />
            <stop offset=".8" stopColor="#f3a65f" />
            <stop offset="1" stopColor="#ffd38a" />
          </linearGradient>
          <linearGradient id="cielo-noche" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#070b1f" />
            <stop offset=".7" stopColor="#18224a" />
            <stop offset="1" stopColor="#2b3463" />
          </linearGradient>
          <radialGradient id="halo-luna">
            <stop offset="0" stopColor="#f6efd8" stopOpacity=".5" />
            <stop offset="1" stopColor="#f6efd8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="halo-sol">
            <stop offset="0" stopColor="#fff6d0" stopOpacity=".9" />
            <stop offset="1" stopColor="#fff6d0" stopOpacity="0" />
          </radialGradient>
          <clipPath id="vidrio"><rect x="22" y="22" width="296" height="350" /></clipPath>
        </defs>

        <rect x="0" y="0" width="340" height="394" rx="4" fill="var(--marco)" {...T} />
        <g clipPath="url(#vidrio)">
          <rect x="22" y="22" width="296" height="350" fill={`url(#cielo-${momento})`} className="cielo" />
          {momento === 'noche' && (
            <g>
              {ESTRELLAS.map((e, i) => (
                <circle key={i} cx={e.x} cy={e.y} r={e.r} fill="#fff" className="estrella-cielo" style={{ animationDelay: `${e.d}s` }} />
              ))}
              <circle cx="236" cy="92" r="60" fill="url(#halo-luna)" />
              <circle cx="236" cy="92" r="22" fill="#f3ecd2" />
              <circle cx="244" cy="86" r="5" fill="#ddd3b4" />
              <circle cx="230" cy="100" r="3.5" fill="#ddd3b4" />
            </g>
          )}
          {momento === 'manana' && (
            <g>
              <circle cx="96" cy="92" r="70" fill="url(#halo-sol)" />
              <circle cx="96" cy="92" r="24" fill="#fff6d6" />
              <g className="nubes">
                <ellipse cx="60" cy="170" rx="46" ry="14" fill="#fff" opacity=".85" />
                <ellipse cx="88" cy="160" rx="30" ry="16" fill="#fff" opacity=".9" />
                <ellipse cx="250" cy="120" rx="40" ry="11" fill="#fff" opacity=".75" />
                <ellipse cx="274" cy="112" rx="24" ry="12" fill="#fff" opacity=".8" />
                <ellipse cx="400" cy="150" rx="44" ry="12" fill="#fff" opacity=".8" />
              </g>
            </g>
          )}
          {momento === 'tarde' && (
            <g>
              <circle cx="250" cy="282" r="80" fill="url(#halo-sol)" opacity=".8" />
              <circle cx="250" cy="282" r="30" fill="#ffc074" />
              <g className="nubes">
                <ellipse cx="80" cy="140" rx="60" ry="8" fill="#f6b7a0" opacity=".7" />
                <ellipse cx="200" cy="190" rx="70" ry="7" fill="#f8c196" opacity=".6" />
              </g>
            </g>
          )}
          <path d="M22 300 L70 262 L112 286 L168 236 L222 280 L262 250 L318 290 V372 H22Z" fill={montes[0]} />
          <path d="M22 324 L88 290 L140 318 L196 284 L250 318 L318 300 V372 H22Z" fill={montes[1]} />
          <path d="M22 348 Q120 330 200 346 T318 340 V372 H22Z" fill={montes[2]} />
          {momento === 'noche' && (
            <g fill="#ffd48a">
              {[40, 64, 110, 150, 186, 230, 270, 300].map((x, i) => (
                <circle key={x} cx={x} cy={352 + (i % 3) * 5} r="1.4" className="luz-pueblo" style={{ animationDelay: `${i * 0.4}s` }} />
              ))}
            </g>
          )}
          <rect x="22" y="22" width="296" height="350" fill="url(#reflejo)" />
          <defs>
            <linearGradient id="reflejo" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".16" />
              <stop offset=".35" stopColor="#fff" stopOpacity="0" />
              <stop offset=".5" stopColor="#fff" stopOpacity=".08" />
              <stop offset=".6" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
        </g>
        <rect x="22" y="22" width="296" height="350" fill="none" stroke="rgb(0 0 0 / .25)" strokeWidth="3" />
        <rect x="167" y="22" width="6" height="350" fill="var(--marco)" {...T} />
        <rect x="22" y="192" width="296" height="6" fill="var(--marco)" {...T} />
        <rect x="-12" y="376" width="364" height="22" rx="3" fill="var(--marco)" {...T} />
        <rect x="-12" y="396" width="364" height="8" fill="#000" opacity=".18" />
      </svg>
    </button>
  )
}

/* ---------- Cortinas y barra ---------- */

export function Cortinas() {
  return (
    <svg className="cortinas" width="520" height="640" viewBox="0 0 520 640" aria-hidden="true">
      <defs>
        <linearGradient id="pliegue" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="26" y2="0" spreadMethod="repeat">
          <stop offset="0" stopColor="var(--cortina-sombra)" />
          <stop offset=".45" stopColor="var(--cortina)" />
          <stop offset=".7" stopColor="var(--cortina)" />
          <stop offset="1" stopColor="var(--cortina-sombra)" />
        </linearGradient>
      </defs>
      <path d="M20 22 H128 C130 180 112 290 84 360 C110 450 118 560 124 640 H14 C18 520 26 440 40 360 C26 290 20 180 20 22Z" fill="url(#pliegue)" {...T} />
      <path d="M500 22 H392 C390 180 408 290 436 360 C410 450 402 560 396 640 H506 C502 520 494 440 480 360 C494 290 500 180 500 22Z" fill="url(#pliegue)" {...T} />
      <path d="M58 352 q26 8 48 4" stroke="var(--acento)" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M414 356 q22 4 48 -4" stroke="var(--acento)" strokeWidth="6" fill="none" strokeLinecap="round" />
      <rect x="0" y="12" width="520" height="10" rx="5" fill="var(--laton)" {...T} />
      <circle cx="6" cy="17" r="10" fill="var(--laton)" />
      <circle cx="514" cy="17" r="10" fill="var(--laton)" />
    </svg>
  )
}

/* ---------- Escalera de biblioteca ---------- */

export function Escalera() {
  const peldanos = Array.from({ length: 11 }, (_, i) => 70 + i * 76)
  const enRiel = (y: number, x0: number, x1: number) => x0 + (x1 - x0) * (1 - y / 880)
  return (
    <svg className="escalera" width="190" height="900" viewBox="0 0 190 900" aria-hidden="true">
      {peldanos.map((y) => (
        <rect key={y} x={enRiel(y, 14, 96)} y={y} width={enRiel(y, 74, 156) - enRiel(y, 14, 96) + 6} height="9" rx="2" fill="var(--madera-luz)" {...T} />
      ))}
      <path d="M14 880 L96 0 L108 0 L28 880Z" fill="var(--madera)" {...T} />
      <path d="M74 880 L156 0 L168 0 L88 880Z" fill="var(--madera)" {...T} />
      <path d="M96 0 L108 0 L104 30 Z" fill="var(--madera-luz)" />
      <circle cx="104" cy="6" r="7" fill="var(--laton)" />
      <circle cx="162" cy="6" r="7" fill="var(--laton)" />
    </svg>
  )
}

/* ---------- Sillón orejero con manta ---------- */

export function Sillon() {
  return (
    <svg className="sillon" width="340" height="400" viewBox="0 0 340 400" aria-hidden="true">
      <defs>
        <linearGradient id="tela-sillon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--sillon-luz)" />
          <stop offset="1" stopColor="var(--sillon)" />
        </linearGradient>
        <pattern id="cuadros" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
          <rect width="22" height="22" fill="var(--manta)" />
          <rect width="22" height="6" y="8" fill="var(--manta-2)" opacity=".8" />
          <rect width="6" height="22" x="8" fill="var(--manta-2)" opacity=".55" />
        </pattern>
      </defs>
      <ellipse cx="170" cy="388" rx="160" ry="14" fill="#000" opacity=".28" />
      <rect x="62" y="356" width="14" height="34" rx="4" fill="var(--madera-borde)" />
      <rect x="264" y="356" width="14" height="34" rx="4" fill="var(--madera-borde)" />
      <path d="M70 60 Q170 -6 270 60 L282 250 L58 250Z" fill="url(#tela-sillon)" {...T} />
      {[0, 1, 2].map((f) => [0, 1, 2, 3].map((c) => (
        <circle key={`${f}-${c}`} cx={110 + c * 40 + (f % 2) * 20} cy={70 + f * 50} r="3.2" fill="var(--sillon)" opacity=".9" />
      )))}
      <path d="M70 60 C30 66 26 120 34 168 L52 268 L84 254 L84 90Z" fill="var(--sillon)" {...T} />
      <path d="M270 60 C310 66 314 120 306 168 L288 268 L256 254 L256 90Z" fill="var(--sillon)" {...T} />
      <rect x="74" y="226" width="192" height="70" rx="22" fill="var(--sillon-luz)" {...T} />
      <rect x="44" y="286" width="252" height="76" rx="12" fill="var(--sillon)" {...T} />
      <rect x="44" y="286" width="252" height="10" rx="5" fill="#000" opacity=".14" />
      <rect x="8" y="200" width="82" height="164" rx="34" fill="url(#tela-sillon)" {...T} />
      <ellipse cx="49" cy="214" rx="38" ry="16" fill="var(--sillon-luz)" {...T} />
      <rect x="250" y="200" width="82" height="164" rx="34" fill="url(#tela-sillon)" {...T} />
      <ellipse cx="291" cy="214" rx="38" ry="16" fill="var(--sillon-luz)" {...T} />
      <path d="M96 168 q30 -14 60 6 q8 34 -6 64 q-34 6 -58 -6 q-8 -32 4 -64Z" fill="var(--cojin)" transform="rotate(-10 126 200)" {...T} />
      <path d="M240 196 q40 -10 82 8 l12 120 q-10 26 -40 30 l-26 -24 q-24 -60 -28 -134Z" fill="url(#cuadros)" {...T} />
      <path d="M274 330 l4 22 m10 -24 l4 22 m10 -24 l4 22" stroke="var(--manta-2)" strokeWidth="3" />
    </svg>
  )
}

/* ---------- Mesa auxiliar ---------- */

export function Mesita() {
  return (
    <svg className="mesita" width="150" height="230" viewBox="0 0 150 230" aria-hidden="true">
      <ellipse cx="75" cy="222" rx="54" ry="8" fill="#000" opacity=".3" />
      <path d="M68 30 h14 l6 150 h-26z" fill="var(--madera-borde)" />
      <path d="M30 216 q45 -30 90 0" stroke="var(--madera-borde)" strokeWidth="10" fill="none" strokeLinecap="round" />
      <ellipse cx="75" cy="30" rx="72" ry="16" fill="var(--madera-borde)" />
      <ellipse cx="75" cy="25" rx="72" ry="16" fill="var(--madera)" {...T} />
      <ellipse cx="62" cy="20" rx="34" ry="5" fill="var(--madera-luz)" opacity=".5" />
    </svg>
  )
}

/* ---------- Lámpara de pie (se prende y apaga) ---------- */

export function LamparaPie({ encendida }: { encendida: boolean }) {
  return (
    <div className={`lampara-pie ${encendida ? 'encendida' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 160 560" aria-hidden="true">
        <defs>
          <linearGradient id="pantalla" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="var(--pantalla-sombra)" />
            <stop offset=".5" stopColor="var(--pantalla)" />
            <stop offset="1" stopColor="var(--pantalla-sombra)" />
          </linearGradient>
          <radialGradient id="foco">
            <stop offset="0" stopColor="#fff4d6" />
            <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="80" cy="548" rx="46" ry="9" fill="#000" opacity=".3" />
        <rect x="77" y="110" width="6" height="430" fill="var(--laton)" {...T} />
        <ellipse cx="80" cy="540" rx="40" ry="10" fill="var(--laton)" {...T} />
        <circle className="lampara-foco" cx="80" cy="124" r="40" fill="url(#foco)" />
        <path d="M38 14 L122 14 L150 112 L10 112Z" fill="url(#pantalla)" {...T} />
        <path className="lampara-brillo" d="M38 14 L122 14 L150 112 L10 112Z" fill="#ffe6a8" />
        <rect x="8" y="108" width="144" height="7" rx="3" fill="var(--pantalla-sombra)" />
      </svg>
    </div>
  )
}

/* ---------- Luz de lectura sobre la estantería ---------- */

export function LuzEstante() {
  return (
    <svg className="luz-estante" width="160" height="70" viewBox="0 0 160 70" aria-hidden="true">
      <rect x="74" y="0" width="12" height="20" fill="var(--laton)" />
      <path d="M80 18 q0 22 -30 30" stroke="var(--laton)" strokeWidth="5" fill="none" />
      <path d="M80 18 q0 22 30 30" stroke="var(--laton)" strokeWidth="5" fill="none" />
      <rect x="20" y="42" width="120" height="16" rx="8" fill="var(--laton)" {...T} />
      <rect x="26" y="54" width="108" height="6" rx="3" fill="#fff3cf" className="luz-estante-tubo" />
    </svg>
  )
}

/* ---------- Reloj de pared con la hora de verdad ---------- */

export function Reloj() {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  const s = ahora.getSeconds()
  const m = ahora.getMinutes() + s / 60
  const h = (ahora.getHours() % 12) + m / 60
  const marca = Array.from({ length: 12 }, (_, i) => i * 30)
  return (
    <svg className="reloj" width="104" height="104" viewBox="-52 -52 104 104" role="img" aria-label={`Son las ${ahora.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })}`}>
      <circle r="50" fill="var(--madera-borde)" />
      <circle r="46" fill="var(--laton)" {...T} />
      <circle r="40" fill="#f6f0e0" />
      {marca.map((a) => (
        <rect key={a} x="-1.2" y="-37" width="2.4" height={a % 90 ? 5 : 9} fill="#2b2622" transform={`rotate(${a})`} />
      ))}
      <rect x="-2" y="-22" width="4" height="26" rx="2" fill="#2b2622" transform={`rotate(${h * 30})`} />
      <rect x="-1.4" y="-32" width="2.8" height="36" rx="1.4" fill="#2b2622" transform={`rotate(${m * 6})`} />
      <rect x="-.6" y="-34" width="1.2" height="42" fill="#b8343f" transform={`rotate(${s * 6})`} className="segundero" />
      <circle r="3" fill="#b8343f" />
    </svg>
  )
}

/* ---------- Planta grande de esquina ---------- */

export function PlantaGrande() {
  return (
    <svg className="planta-grande" width="200" height="420" viewBox="0 0 200 420" aria-hidden="true">
      <ellipse cx="100" cy="410" rx="70" ry="10" fill="#000" opacity=".3" />
      <g fill="var(--hoja)" {...T}>
        <path d="M100 300 C60 220 10 220 4 160 C40 160 84 200 100 290Z" />
        <path d="M100 300 C90 200 40 120 60 50 C96 90 112 200 102 296Z" />
        <path d="M100 300 C120 210 170 170 196 120 C196 190 140 250 104 298Z" />
        <path d="M100 300 C130 230 120 120 150 40 C170 110 150 230 106 300Z" />
        <path d="M98 300 C70 250 40 260 20 230 C60 230 80 260 98 296Z" />
      </g>
      <g stroke="var(--hoja-vena)" strokeWidth="2" fill="none" opacity=".6">
        <path d="M100 296 C70 230 40 200 14 166" />
        <path d="M100 296 C92 200 70 120 62 58" />
        <path d="M102 296 C130 220 160 170 190 128" />
        <path d="M104 296 C130 220 140 120 148 48" />
      </g>
      <path d="M44 300 h112 l-14 112 h-84z" fill="var(--maceta)" {...T} />
      <rect x="38" y="292" width="124" height="20" rx="4" fill="var(--maceta-luz)" {...T} />
    </svg>
  )
}

/* ---------- Tapete ---------- */

export function Tapete() {
  return (
    <svg className="tapete" width="720" height="170" viewBox="0 0 720 170" aria-hidden="true">
      <ellipse cx="360" cy="85" rx="356" ry="82" fill="var(--tapete-2)" {...T} />
      <ellipse cx="360" cy="85" rx="330" ry="70" fill="var(--tapete)" />
      <ellipse cx="360" cy="85" rx="300" ry="58" fill="none" stroke="var(--tapete-2)" strokeWidth="3" strokeDasharray="10 8" />
      <ellipse cx="360" cy="85" rx="200" ry="36" fill="none" stroke="var(--tapete-2)" strokeWidth="2" opacity=".7" />
      <ellipse cx="360" cy="85" rx="90" ry="16" fill="var(--tapete-2)" opacity=".5" />
    </svg>
  )
}

/* ---------- Calendario de pared (abre Mi año) ---------- */

export function Calendario({ anio, leidos, onClick }: { anio: number; leidos: number; onClick: () => void }) {
  return (
    <button className="calendario" onClick={onClick} aria-label={`Ver tu resumen de ${anio}`}>
      <span className="cal-clavo" aria-hidden="true" />
      <span className="cal-anillas" aria-hidden="true" />
      <span className="cal-anio">{anio}</span>
      <span className="cal-num">{leidos}</span>
      <span className="cal-txt">{leidos === 1 ? 'libro leído' : 'libros leídos'}</span>
    </button>
  )
}

/* ---------- Guirnalda de lucecitas sobre la estantería ---------- */

const COLORES_FOCO = ['#ffd1dc', '#fff2b8', '#ffc2e2', '#e8d4ff', '#ffe0c2']

export function Guirnalda() {
  const ancho = 800
  const tramos = 4
  const paso = ancho / tramos
  const puntos: { x: number; y: number }[] = []
  for (let i = 0; i <= 64; i++) {
    const x = (i / 64) * ancho
    const t = (x % paso) / paso
    puntos.push({ x, y: 14 + Math.sin(Math.PI * t) * 34 })
  }
  const d = puntos.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const focos = puntos.filter((_, i) => i % 3 === 1)
  return (
    <svg className="guirnalda" width={ancho} height="70" viewBox={`0 0 ${ancho} 70`} aria-hidden="true">
      <path d={d} stroke="#8a6a62" strokeWidth="1.4" fill="none" />
      {focos.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y + 3})`}>
          <circle className="foquito-halo" r="11" fill={COLORES_FOCO[i % 5]} opacity=".35" />
          <rect x="-1.8" y="-4" width="3.6" height="4" fill="#8a6a62" />
          <ellipse className="foquito" cy="4" rx="3.4" ry="5" fill={COLORES_FOCO[i % 5]} style={{ animationDelay: `${(i % 7) * 0.35}s` }} />
        </g>
      ))}
    </svg>
  )
}
