import { spawnSync } from 'node:child_process'
import { build } from 'esbuild'

await build({
  entryPoints: ['tests/core/geometry3d.test.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'dist-tests/geometry3d/geometry3d.test.mjs',
  external: ['node:test', 'node:assert', 'node:assert/strict'],
  sourcemap: 'inline',
})

const result = spawnSync(
  process.execPath,
  ['--test', 'dist-tests/geometry3d/geometry3d.test.mjs'],
  { stdio: 'inherit' },
)

process.exit(result.status ?? 1)
