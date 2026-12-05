import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Versión de muestra en un solo archivo HTML: datos de ejemplo en memoria, sin PWA ni nube.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  define: { 'import.meta.env.VITE_DEMO': JSON.stringify('1'), 'import.meta.env.VITE_SUPABASE_URL': '""' },
  build: { outDir: 'dist-demo' }
})
