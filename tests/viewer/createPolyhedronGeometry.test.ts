import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  PLATONIC_SOLIDS,
  type PolyhedronDefinition,
} from '../../src/core/polyhedra/platonicSolids.ts'
import { createPolyhedronGeometry } from '../../src/viewer/createPolyhedronGeometry.ts'

describe('createPolyhedronGeometry', () => {
  for (const [id, solid] of Object.entries(PLATONIC_SOLIDS)) {
    it(`converts the canonical ${id} without changing its vertex count`, () => {
      const geometry = createPolyhedronGeometry(solid)
      const positions = geometry.getAttribute('position')
      const indices = geometry.getIndex()
      const expectedTriangleCount = solid.faces.reduce(
        (total, face) => total + face.length - 2,
        0,
      )

      assert.equal(positions.count, solid.vertices.length)
      assert.ok(indices)
      assert.equal(indices.count, expectedTriangleCount * 3)
      assert.ok(geometry.boundingSphere)

      for (let index = 0; index < indices.count; index += 1) {
        const vertexIndex = indices.getX(index)
        assert.ok(Number.isInteger(vertexIndex))
        assert.ok(vertexIndex >= 0 && vertexIndex < positions.count)
      }

      geometry.dispose()
    })
  }

  it('rejects a face with an out-of-range vertex index', () => {
    const solid = PLATONIC_SOLIDS.tetrahedron
    const invalid: PolyhedronDefinition = {
      ...solid,
      faces: [[0, 1, 99], ...solid.faces.slice(1)],
    }

    assert.throws(() => createPolyhedronGeometry(invalid), RangeError)
  })

  it('rejects a face with fewer than three vertices', () => {
    const solid = PLATONIC_SOLIDS.tetrahedron
    const invalid: PolyhedronDefinition = {
      ...solid,
      faces: [[0, 1], ...solid.faces.slice(1)],
    }

    assert.throws(() => createPolyhedronGeometry(invalid), RangeError)
  })
})
