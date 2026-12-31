// Node 24 strips TypeScript types when invoked with --experimental-strip-types.
import { spawnSync } from 'node:child_process'

const result = spawnSync(
  process.execPath,
  ['--experimental-strip-types', '--test', 'tests/ui/viewerStartupError.test.ts', 'tests/ui/helpPanel.test.ts', 'tests/ui/measurementInset.test.ts', 'tests/ui/drawing2dGeometry.test.ts', 'tests/ui/netPreviewViewBox.test.ts', 'tests/ui/netPreviewWorkspace.test.ts'],
  { stdio: 'inherit' },
)

process.exit(result.status ?? 1)
