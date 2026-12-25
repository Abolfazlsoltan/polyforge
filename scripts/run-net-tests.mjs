import { spawnSync } from 'node:child_process'
import { build } from 'esbuild'

await Promise.all([
  build({
    entryPoints: ['tests/core/unfoldPolyhedron.test.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: 'dist-tests/unfolding.test.mjs',
    external: ['node:test', 'node:assert', 'node:assert/strict'],
    sourcemap: 'inline',
  }),
  build({
    entryPoints: ['tests/ui/netPreviewGeometry.test.ts'],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile: 'dist-tests/net-preview-geometry.test.mjs',
    external: ['node:test', 'node:assert', 'node:assert/strict'],
    sourcemap: 'inline',
  }),
])

const result = spawnSync(
  process.execPath,
  ['--test', 'dist-tests/unfolding.test.mjs', 'dist-tests/net-preview-geometry.test.mjs'],
  { stdio: 'inherit' },
)

process.exit(result.status ?? 1)
