import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Política de seguridad de contenido para la compilación pública.
// Solo se inyecta en `vite build`: el servidor de desarrollo usa scripts en línea para recargar módulos.
// HSTS, X-Frame-Options y frame-ancestors no funcionan en <meta>; deben llegar como cabeceras del hosting.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: https://d39ru7awumhhs2.cloudfront.net",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.open-meteo.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
].join('; ')

function securityMeta(): Plugin {
  return {
    name: 'solara-security-meta',
    apply: 'build',
    transformIndexHtml() {
      return [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy }, injectTo: 'head-prepend' },
        { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head-prepend' },
      ]
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), securityMeta()],
})
