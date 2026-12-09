import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'

const destination = 'dist/shopify-theme'
const assets = join(destination, 'assets')
const html = await readFile('dist/index.html', 'utf8')
const entry = html.match(/<script type="module"[^>]+src="([^"]+)"/)?.[1]
const stylesheet = html.match(/<link rel="stylesheet"[^>]+href="([^"]+)"/)?.[1]
if (!entry || !stylesheet) throw new Error('No se encontraron los archivos de entrada de SOLARA.')

await cp('shopify', destination, { recursive: true })
await cp('dist/assets', assets, { recursive: true })
for (const path of await readdir('public', { recursive: true })) {
  if (/\.(?:svg|webp|jpg|png)$/.test(path)) {
    await cp(join('public', path), join(assets, basename(path)))
  }
}
for (const path of await readdir('src/assets/products')) {
  if (path.endsWith('.webp')) await cp(join('src/assets/products', path), join(assets, path))
}
await mkdir(join(destination, 'snippets'), { recursive: true })
await writeFile(join(destination, 'snippets/solara-bundle.liquid'), `{% doc %}
Carga los archivos compilados de SOLARA desde el CDN de Shopify.
{% enddoc %}
{{ '${basename(stylesheet)}' | asset_url | stylesheet_tag }}
<script type="module" src="{{ '${basename(entry)}' | asset_url }}"></script>
`)
