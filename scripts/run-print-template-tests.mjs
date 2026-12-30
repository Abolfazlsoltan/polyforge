import { spawnSync } from 'node:child_process'
import { build } from 'esbuild'

await build({
  entryPoints: [
    'tests/core/glueTabs.test.ts',
    'tests/core/netSvg.test.ts',
    'tests/core/netLayout.test.ts',
  ],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outdir: 'dist-tests/print-template',
  outExtension: { '.js': '.mjs' },
  external: ['node:test', 'node:assert', 'node:assert/strict', 'node:fs', 'node:path'],
  sourcemap: 'inline',
})

const result = spawnSync(
  process.execPath,
  [
    '--test',
    'dist-tests/print-template/glueTabs.test.mjs',
    'dist-tests/print-template/netSvg.test.mjs',
    'dist-tests/print-template/netLayout.test.mjs',
  ],
  { stdio: 'inherit' },
)

process.exit(result.status ?? 1)
