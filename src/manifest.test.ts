import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '..')
const manifest = JSON.parse(readFileSync(resolve(root, 'public/manifest.json'), 'utf8'))
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))

describe('manifest.json', () => {
  it('uses the same version as package.json', () => {
    expect(manifest.version).toBe(pkg.version)
  })

  it('asks only for the permissions it needs, with no always-on page access', () => {
    expect([...manifest.permissions].sort()).toEqual([
      'activeTab',
      'contextMenus',
      'scripting',
      'storage',
    ])
    expect(manifest.content_scripts).toBeUndefined()
    expect(manifest.host_permissions).toBeUndefined()
  })

  it('ships every icon it declares, at the declared size', () => {
    for (const [size, path] of Object.entries<string>(manifest.icons)) {
      const file = resolve(root, 'public', path)
      expect(existsSync(file), path).toBe(true)
      const png = readFileSync(file)
      expect(png.readUInt32BE(16), `${path} width`).toBe(Number(size))
      expect(png.readUInt32BE(20), `${path} height`).toBe(Number(size))
    }
  })

  it('keeps the store description short and free of keyword lists', () => {
    // The Chrome Web Store caps it at 132 characters and rejects keyword spam.
    expect(manifest.description.length).toBeLessThanOrEqual(132)
    const formatNames = manifest.description.match(/\b(hex|rgb|hsl|hsv|hwb|oklch)\b/gi) ?? []
    expect(formatNames.length).toBeLessThanOrEqual(1)
  })

  it('declares the pick shortcut and a module service worker', () => {
    expect(manifest.commands['pick-color'].suggested_key.default).toBe('Ctrl+Shift+Y')
    expect(manifest.background).toEqual({ service_worker: 'background.js', type: 'module' })
  })
})
