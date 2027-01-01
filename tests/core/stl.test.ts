import test from 'node:test'
import assert from 'node:assert/strict'
import { createBox3, createBoxMesh3 } from '../../src/core/geometry3d/primitives.ts'
import { PLATONIC_SOLIDS } from '../../src/core/polyhedra/platonicSolids.ts'
import {
  exportAsciiStl,
  parseAsciiStl,
  signedVolumeOfStlTriangles,
} from '../../src/core/export/stl.ts'

test('exports a closed outward box as ASCII STL and round-trips its volume', () => {
  const mesh = createBoxMesh3('unit-box', 'Unit Box', createBox3([0, 0, 0], [2, 2, 2]))
  const result = exportAsciiStl(mesh, { scale: 10, units: 'mm' })
  assert.equal(result.status, 'success')
  if (result.status !== 'success') return

  assert.equal(result.document.solidName, 'Unit_Box')
  assert.equal(result.document.triangleCount, 12)
  assert.equal(result.document.scale, 10)
  assert.equal(result.document.units, 'mm')
  assert.match(result.document.stl, /^solid Unit_Box\n/)
  assert.match(result.document.stl, /endsolid Unit_Box\n$/)

  const parsed = parseAsciiStl(result.document.stl)
  assert.equal(parsed.solidName, 'Unit_Box')
  assert.equal(parsed.triangles.length, 12)
  const volume = signedVolumeOfStlTriangles(parsed.triangles)
  assert.ok(Math.abs(volume - 8000) < 1e-6)
})

test('exports every Platonic solid without dropping or duplicating triangles', () => {
  const expected = {
    tetrahedron: 4,
    cube: 12,
    octahedron: 8,
    dodecahedron: 12 * 3,
    icosahedron: 20,
  } as const

  for (const solid of Object.values(PLATONIC_SOLIDS)) {
    const result = exportAsciiStl(solid)
    assert.equal(result.status, 'success', solid.id)
    if (result.status !== 'success') continue
    assert.equal(result.document.triangleCount, expected[solid.id])
    const parsed = parseAsciiStl(result.document.stl)
    assert.ok(signedVolumeOfStlTriangles(parsed.triangles) > 0)
  }
})

test('refuses open, inward, and non-finite meshes instead of writing a file', () => {
  const box = createBoxMesh3('open-box', 'Open Box', createBox3([0, 0, 0], [1, 1, 1]))
  const open = exportAsciiStl({
    name: 'Open Box',
    vertices: box.vertices,
    faces: box.faces.slice(0, box.faces.length - 1),
  })
  assert.equal(open.status, 'unsupported')
  if (open.status === 'unsupported') assert.match(open.reason, /not closed|edge/)

  const tetra = PLATONIC_SOLIDS.tetrahedron
  const inward = exportAsciiStl({
    name: 'Inward Tetrahedron',
    vertices: tetra.vertices,
    faces: tetra.faces.map((face) => [...face].reverse()),
  })
  assert.equal(inward.status, 'unsupported')
  if (inward.status === 'unsupported') assert.match(inward.reason, /inward/)

  const invalid = exportAsciiStl({
    name: 'Broken',
    vertices: [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, Number.NaN],
    ],
    faces: [
      [0, 2, 1],
      [0, 1, 3],
      [0, 3, 2],
      [1, 2, 3],
    ],
  })
  assert.equal(invalid.status, 'unsupported')
  if (invalid.status === 'unsupported') assert.match(invalid.reason, /finite/)
})

test('rejects a non-positive scale and a truncated STL document', () => {
  const tetra = PLATONIC_SOLIDS.tetrahedron
  const scaled = exportAsciiStl(tetra, { scale: 0 })
  assert.equal(scaled.status, 'unsupported')

  assert.throws(() => parseAsciiStl('solid broken\nendsolid broken\n'), /solid declaration|no triangles/)
})
