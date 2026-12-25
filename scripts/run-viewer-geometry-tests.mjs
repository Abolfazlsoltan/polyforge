import { spawnSync } from 'node:child_process'
import { build } from 'esbuild'

await build({
  entryPoints: ['tests/viewer/createPolyhedronGeometry.test.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'dist-tests/viewer-geometry.test.mjs',
  external: ['node:test', 'node:assert', 'node:assert/strict'],
  sourcemap: 'inline',
})

const result = spawnSync(process.execPath, ['--test', 'dist-tests/viewer-geometry.test.mjs'], {
  stdio: 'inherit',
})

process.exit(result.status ?? 1)
