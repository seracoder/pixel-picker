// Packs dist/ into pixel-picker-v<version>.zip, ready to upload to the Chrome Web Store.
// The manifest must sit at the root of the zip, so the *contents* of dist/ are added, not the folder.
import { createWriteStream, existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ZipArchive } from 'archiver'

const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')

if (!existsSync(resolve(dist, 'manifest.json'))) {
  console.error('dist/manifest.json not found. Run `pnpm build` first.')
  process.exit(1)
}

const { version } = JSON.parse(readFileSync(resolve(dist, 'manifest.json'), 'utf8'))
const outFile = resolve(root, 'versions', `pixel-picker-v${version}.zip`)

const output = createWriteStream(outFile)
const archive = new ZipArchive({ zlib: { level: 9 } })

output.on('close', () => {
  console.log(`Wrote ${outFile} (${(archive.pointer() / 1024).toFixed(1)} KB)`)
})
archive.on('error', (error) => {
  throw error
})

archive.pipe(output)
archive.directory(dist, false)
await archive.finalize()
