import { spawnSync } from 'node:child_process'
import { build } from 'esbuild'

await build({
  entryPoints: ['tests/core/geometry2d.test.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'dist-tests/geometry2d/geometry2d.test.mjs',
  external: ['node:test', 'node:assert', 'node:assert/strict'],
  sourcemap: 'inline',
})

const result = spawnSync(
  process.execPath,
  ['--test', 'dist-tests/geometry2d/geometry2d.test.mjs'],
  { stdio: 'inherit' },
)

process.exit(result.status ?? 1)
