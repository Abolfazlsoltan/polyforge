import { spawnSync } from 'node:child_process'
import { build } from 'esbuild'

await build({
  entryPoints: ['src/viewer/selectionMapping.test.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'dist-tests/selection-mapping.test.mjs',
  external: ['node:test', 'node:assert', 'node:assert/strict'],
  sourcemap: 'inline',
})

const result = spawnSync(
  process.execPath,
  ['--test', 'dist-tests/selection-mapping.test.mjs'],
  { stdio: 'inherit' },
)

process.exit(result.status ?? 1)
