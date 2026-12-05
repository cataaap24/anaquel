import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ProveedorBiblioteca } from './lib/store'
import App from './App'
import './styles/fuentes.css'
import '@fontsource/schibsted-grotesk/latin-400.css'
import '@fontsource/schibsted-grotesk/latin-500.css'
import '@fontsource/schibsted-grotesk/latin-600.css'
import '@fontsource/caveat/latin-500.css'
import '@fontsource/caveat/latin-600.css'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/gaegu/latin-400.css'
import '@fontsource/gaegu/latin-700.css'
import './styles/base.css'
import './styles/piezas.css'
import './styles/habitacion.css'
import './styles/vistas.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProveedorBiblioteca>
      <App />
    </ProveedorBiblioteca>
  </StrictMode>
)
