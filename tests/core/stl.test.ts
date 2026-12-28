import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { PLATONIC_SOLIDS } from '../../src/core/polyhedra/platonicSolids.ts'
import { exportPolyhedronStl } from '../../src/core/export/stl.ts'

describe('exportPolyhedronStl', () => {
  it('exports a valid ASCII STL for the tetrahedron with four triangles', () => {
    const result = exportPolyhedronStl(PLATONIC_SOLIDS.tetrahedron)
    assert.equal(result.status, 'success')
    if (result.status !== 'success') return

    const { stl, triangleCount } = result.document
    assert.equal(triangleCount, 4)
    assert.match(stl, /^solid Tetrahedron\n/)
    assert.match(stl, /endsolid Tetrahedron\n$/)
    assert.equal((stl.match(/facet normal/g) ?? []).length, 4)
    assert.equal((stl.match(/vertex /g) ?? []).length, 12)
    assert.ok(!/NaN|Infinity/.test(stl))
  })

  it('exports all five Platonic solids as closed triangular meshes', () => {
    for (const solid of Object.values(PLATONIC_SOLIDS)) {
      const result = exportPolyhedronStl(solid)
      assert.equal(result.status, 'success', solid.name + ' should export')
      if (result.status !== 'success') continue
      assert.ok(result.document.triangleCount >= solid.faces.length)
      assert.match(result.document.stl, new RegExp('solid ' + solid.name))
      assert.ok(!/NaN|Infinity/.test(result.document.stl))
    }
  })

  it('rejects an open mesh that is missing a face', () => {
    const open = {
      ...PLATONIC_SOLIDS.tetrahedron,
      faces: PLATONIC_SOLIDS.tetrahedron.faces.slice(0, 3),
    }
    const result = exportPolyhedronStl(open)
    assert.equal(result.status, 'unsupported')
    if (result.status === 'unsupported') {
      assert.match(result.reason, /shared by/)
    }
  })

  it('rejects inconsistent winding', () => {
    const flipped = {
      ...PLATONIC_SOLIDS.tetrahedron,
      faces: [
        [2, 0, 1],
        [1, 0, 3],
        [3, 0, 2],
        [3, 1, 2], // reversed
      ],
    }
    const result = exportPolyhedronStl(flipped)
    assert.equal(result.status, 'unsupported')
  })

  it('uses a custom solid name', () => {
    const result = exportPolyhedronStl(PLATONIC_SOLIDS.cube, { solidName: 'UnitCube' })
    assert.equal(result.status, 'success')
    if (result.status === 'success') {
      assert.match(result.document.stl, /solid UnitCube/)
    }
  })
})
