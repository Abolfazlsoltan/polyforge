import { spawnSync } from 'node:child_process'
import { build } from 'esbuild'

await build({
  entryPoints: [
    'tests/core/measurePolyhedron.test.ts',
    'tests/core/projectDocument.test.ts',
  ],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outdir: 'dist-tests/core',
  entryNames: '[name]',
  outExtension: { '.js': '.mjs' },
  external: ['node:test', 'node:assert', 'node:assert/strict'],
  sourcemap: 'inline',
})

const result = spawnSync(
  process.execPath,
  ['--test', 'dist-tests/core/measurePolyhedron.test.mjs', 'dist-tests/core/projectDocument.test.mjs'],
  { stdio: 'inherit' },
)

process.exit(result.status ?? 1)
