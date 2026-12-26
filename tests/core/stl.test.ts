import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { PLATONIC_SOLIDS } from '../../src/core/polyhedra/platonicSolids.ts'
import { exportStl } from '../../src/core/export/stl.ts'

describe('exportStl', () => {
  it('exports a valid ASCII STL for the tetrahedron', () => {
    const result = exportStl(PLATONIC_SOLIDS.tetrahedron)
    assert.equal(result.status, 'success')
    if (result.status !== 'success') return

    assert.equal(result.triangleCount, 4)
    assert.match(result.stl, /^solid Tetrahedron\n/)
    assert.match(result.stl, /endsolid Tetrahedron\n$/)
    assert.equal((result.stl.match(/facet normal/g) ?? []).length, 4)
    assert.equal((result.stl.match(/vertex /g) ?? []).length, 12)
    assert.ok(!/NaN|Infinity|-Infinity/.test(result.stl))
  })

  it('exports the five Platonic solids with the expected triangle counts', () => {
    const expectations: Record<string, number> = {
      tetrahedron: 4,
      cube: 12,
      octahedron: 8,
      dodecahedron: 36,
      icosahedron: 20,
    }
    for (const [id, expectedTriangles] of Object.entries(expectations)) {
      const solid = PLATONIC_SOLIDS[id as keyof typeof PLATONIC_SOLIDS]
      const result = exportStl(solid)
      assert.equal(result.status, 'success', id)
      if (result.status === 'success') {
        assert.equal(result.triangleCount, expectedTriangles, id)
      }
    }
  })

  it('applies a positive scale and custom name', () => {
    const result = exportStl(PLATONIC_SOLIDS.cube, { scaleMmPerUnit: 10, name: 'UnitCube' })
    assert.equal(result.status, 'success')
    if (result.status === 'success') {
      assert.match(result.stl, /^solid UnitCube\n/)
      assert.ok(result.stl.includes('vertex 10.000000'))
    }
  })

  it('rejects non-positive scale', () => {
    const result = exportStl(PLATONIC_SOLIDS.tetrahedron, { scaleMmPerUnit: 0 })
    assert.equal(result.status, 'unsupported')
    if (result.status === 'unsupported') {
      assert.match(result.reason, /Scale must be a finite positive number/)
    }
  })

  it('rejects a mesh with a non-manifold edge', () => {
    const faces = [...PLATONIC_SOLIDS.tetrahedron.faces]
    faces[3] = faces[0]
    const broken = {
      ...PLATONIC_SOLIDS.tetrahedron,
      faces,
    }
    const result = exportStl(broken)
    assert.equal(result.status, 'unsupported')
    if (result.status === 'unsupported') {
      assert.match(result.reason, /incident to/)
    }
  })

  it('rejects a face wound so its normal points inward', () => {
    const faces = PLATONIC_SOLIDS.tetrahedron.faces.map((face, index) =>
      index === 0 ? ([face[0], face[2], face[1]] as const) : face,
    )
    const reversed = {
      ...PLATONIC_SOLIDS.tetrahedron,
      faces,
    }
    const result = exportStl(reversed)
    assert.equal(result.status, 'unsupported')
    if (result.status === 'unsupported') {
      assert.match(result.reason, /points outward/)
    }
  })
})
