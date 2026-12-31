import { defineConfig } from 'tsup'
import { readFileSync } from 'node:fs'

// Compile the shared algorithms into editable templates, not runtime
// dependencies. The generated modules supply their own local imports.
function sharedSource(file: string) {
  return readFileSync('../whenny/src/' + file, 'utf8')
    .replace(/^import .* from ['"]\.\.?\/[^'"]+['"];?$/gm, '')
    .trim()
}
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))

export default defineConfig({
  define: {
    __ZONE_SOURCE__: JSON.stringify(sharedSource('core/zoned.ts')),
    __OPERATIONS_SOURCE__: JSON.stringify(sharedSource('core/operations.ts')),
    __BUSINESS_SOURCE__: JSON.stringify(sharedSource('calendar/business.ts')),
    __CLI_VERSION__: JSON.stringify(version),
  },
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  minify: true,
  // The standalone CLI must be able to serve its tools without a sibling install.
  noExternal: ['whenny'],
  // Shebang is already in src/index.ts, no need for banner
})
