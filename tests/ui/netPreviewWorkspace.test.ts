import test from 'node:test'
import assert from 'node:assert/strict'
import { PLATONIC_SOLIDS } from '../../src/core/polyhedra/platonicSolids.ts'
import { buildNetPreviewState } from '../../src/ui/netPreviewWorkspace.ts'

test('builds a dimensioned SVG preview from canonical tetrahedron data', () => {
  const state = buildNetPreviewState(PLATONIC_SOLIDS.tetrahedron)
  assert.equal(state.status, 'ready')
  if (state.status !== 'ready') return
  assert.match(state.svg, /<svg/)
  assert.match(state.svg, /cut-lines/)
  assert.match(state.svg, /fold-lines/)
  assert.ok(state.width > 0)
  assert.ok(state.height > 0)
})

test('reports unsafe or unsupported nets without producing a preview', () => {
  for (const solid of Object.values(PLATONIC_SOLIDS)) {
    const state = buildNetPreviewState(solid)
    if (state.status !== 'ready') {
      assert.ok(state.message.length > 0)
      assert.equal('svg' in state, false)
    }
  }
})
