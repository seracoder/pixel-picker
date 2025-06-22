export const EXPORT_FORMATS = [
  { id: 'list', label: 'Plain list' },
  { id: 'css', label: 'CSS variables' },
  { id: 'scss', label: 'SCSS variables' },
  { id: 'tailwind4', label: 'Tailwind v4 (@theme)' },
  { id: 'tailwind3', label: 'Tailwind v3 config' },
  { id: 'json', label: 'JSON' },
] as const

export type ExportFormat = (typeof EXPORT_FORMATS)[number]['id']

export const slugify = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'palette'

/** Turns a palette into text for a stylesheet, a Tailwind config, JSON or a plain list. */
export const exportPalette = (name: string, colors: string[], format: ExportFormat): string => {
  const slug = slugify(name)
  switch (format) {
    case 'list':
      return colors.join(', ')
    case 'css':
      return `:root {\n${colors.map((c, i) => `  --${slug}-${i + 1}: ${c};`).join('\n')}\n}`
    case 'scss':
      return colors.map((c, i) => `$${slug}-${i + 1}: ${c};`).join('\n')
    case 'tailwind4':
      return `@theme {\n${colors.map((c, i) => `  --color-${slug}-${i + 1}: ${c};`).join('\n')}\n}`
    case 'tailwind3':
      return [
        'module.exports = {',
        '  theme: {',
        '    extend: {',
        '      colors: {',
        `        '${slug}': {`,
        ...colors.map((c, i) => `          ${i + 1}: '${c}',`),
        '        },',
        '      },',
        '    },',
        '  },',
        '}',
      ].join('\n')
    case 'json':
      return JSON.stringify({ name, colors }, null, 2)
  }
}
