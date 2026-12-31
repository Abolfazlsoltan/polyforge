// Node 24 strips TypeScript types when invoked with --experimental-strip-types.
import { spawnSync } from 'node:child_process'
import { build } from 'esbuild'

const existing = spawnSync(
  process.execPath,
  ['--experimental-strip-types', '--test', 'tests/ui/viewerStartupError.test.ts', 'tests/ui/helpPanel.test.ts', 'tests/ui/measurementInset.test.ts', 'tests/ui/drawing2dGeometry.test.ts', 'tests/ui/netPreviewViewBox.test.ts'],
  { stdio: 'inherit' },
)
if (existing.status !== 0) process.exit(existing.status ?? 1)

await build({
  entryPoints: ['tests/ui/netPreviewWorkspace.test.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'dist-tests/netPreviewWorkspace.test.mjs',
  external: ['node:test', 'node:assert', 'node:assert/strict'],
  sourcemap: 'inline',
})

const preview = spawnSync(process.execPath, ['--test', 'dist-tests/netPreviewWorkspace.test.mjs'], {
  stdio: 'inherit',
})
process.exit(preview.status ?? 1)
