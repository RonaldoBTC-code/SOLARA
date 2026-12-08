import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

function shopifyEntry(): Plugin {
  return {
    name: 'solara-shopify-entry',
    apply: 'build',
    generateBundle(_, bundle) {
      const entry = Object.values(bundle).find((file) => file.type === 'chunk' && file.isEntry)
      if (entry?.type !== 'chunk') this.error('No se encontró la entrada de SOLARA.')

      const styles = [...(entry.viteMetadata?.importedCss ?? [])]
      if (!styles.length) this.error('No se encontraron los estilos de SOLARA.')

      this.emitFile({
        type: 'asset',
        fileName: 'shopify-entry.js',
        source: `import ${JSON.stringify(`./${entry.fileName}`)};\n`,
      })
      this.emitFile({
        type: 'asset',
        fileName: 'shopify-entry.css',
        source: styles.map((path) => `@import url("./${path}");`).join('\n'),
      })
    },
  }
}

export default defineConfig({
  base: './',
  devtools: { apply: 'serve' },
  plugins: [react(), shopifyEntry()],
})
