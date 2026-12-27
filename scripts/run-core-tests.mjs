import { spawnSync } from 'node:child_process'
import { build } from 'esbuild'

await build({
  entryPoints: [
    'tests/core/measurePolyhedron.test.ts',
    'tests/core/stl.test.ts',
  ],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outdir: 'dist-tests',
  external: ['node:test', 'node:assert', 'node:assert/strict'],
  sourcemap: 'inline',
})

const result = spawnSync(
  process.execPath,
  ['--test', 'dist-tests/measurePolyhedron.test.mjs', 'dist-tests/stl.test.mjs'],
  { stdio: 'inherit' },
)

process.exit(result.status ?? 1)
