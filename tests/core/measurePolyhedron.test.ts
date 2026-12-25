import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  PLATONIC_SOLIDS,
  type PlatonicSolidId,
  type PolyhedronDefinition,
  type Vector3Tuple,
} from '../../src/core/polyhedra/platonicSolids'
import { PolyhedronMeasureError, measurePolyhedron } from '../../src/core/measurements/measurePolyhedron'

const COUNTS: Record<PlatonicSolidId, { vertices: number; edges: number; faces: number }> = {
  tetrahedron: { vertices: 4, edges: 6, faces: 4 },
  cube: { vertices: 8, edges: 12, faces: 6 },
  octahedron: { vertices: 6, edges: 12, faces: 8 },
  dodecahedron: { vertices: 20, edges: 30, faces: 12 },
  icosahedron: { vertices: 12, edges: 30, faces: 20 },
}

function distance(a: Vector3Tuple, b: Vector3Tuple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

function edgeLength(solid: PolyhedronDefinition): number {
  const face = solid.faces[0]
  return distance(solid.vertices[face[0]], solid.vertices[face[1]])
}

function equilateralArea(side: number): number {
  return (Math.sqrt(3) / 4) * side * side
}

function pentagonArea(side: number): number {
  return 0.25 * Math.sqrt(25 + 10 * Math.sqrt(5)) * side * side
}

function expectedArea(id: PlatonicSolidId, side: number): number {
  switch (id) {
    case 'tetrahedron':
      return 4 * equilateralArea(side)
    case 'cube':
      return 6 * side * side
    case 'octahedron':
      return 8 * equilateralArea(side)
    case 'dodecahedron':
      return 12 * pentagonArea(side)
    case 'icosahedron':
      return 20 * equilateralArea(side)
  }
}

function expectedVolume(id: PlatonicSolidId, side: number): number {
  const a3 = side ** 3
  switch (id) {
    case 'tetrahedron':
      return a3 / (6 * Math.sqrt(2))
    case 'cube':
      return a3
    case 'octahedron':
      return (Math.sqrt(2) / 3) * a3
    case 'dodecahedron':
      return ((15 + 7 * Math.sqrt(5)) / 4) * a3
    case 'icosahedron':
      return (5 * (3 + Math.sqrt(5)) / 12) * a3
  }
}

function asDefinition(
  vertices: PolyhedronDefinition['vertices'],
  faces: PolyhedronDefinition['faces'],
): PolyhedronDefinition {
  return { id: 'tetrahedron', name: 'fixture', vertices, faces }
}

describe('measurePolyhedron', () => {
  for (const id of Object.keys(PLATONIC_SOLIDS) as PlatonicSolidId[]) {
    it(`measures the regular ${id}`, () => {
      const solid = PLATONIC_SOLIDS[id]
      const measured = measurePolyhedron(solid)
      const side = edgeLength(solid)
      const counts = COUNTS[id]

      assert.equal(measured.vertexCount, counts.vertices)
      assert.equal(measured.edgeCount, counts.edges)
      assert.equal(measured.faceCount, counts.faces)
      assert.equal(measured.eulerCharacteristic, measured.vertexCount - measured.edgeCount + measured.faceCount)
      assert.equal(measured.eulerCharacteristic, 2)
      assert.ok(measured.signedVolume > 0)
      assert.ok(Math.abs(measured.volume - expectedVolume(id, side)) < 1e-6)
      assert.ok(Math.abs(measured.surfaceArea - expectedArea(id, side)) < 1e-6)
      assert.ok(Math.hypot(...measured.centroid) < 1e-8)
    })
  }

  it('reports absolute volume when winding is reversed', () => {
    const solid = PLATONIC_SOLIDS.tetrahedron
    const reversed = asDefinition(
      solid.vertices,
      solid.faces.map((face) => [...face].reverse()),
    )
    const measured = measurePolyhedron(reversed)
    const expected = expectedVolume('tetrahedron', edgeLength(solid))

    assert.ok(measured.signedVolume < 0)
    assert.ok(Math.abs(measured.volume - expected) < 1e-6)
  })

  it('keeps volume and shifts the centroid when the solid is translated', () => {
    const solid = PLATONIC_SOLIDS.cube
    const shift: Vector3Tuple = [3, -2, 0.5]
    const vertices = solid.vertices.map(
      (vertex) =>
        [vertex[0] + shift[0], vertex[1] + shift[1], vertex[2] + shift[2]] as Vector3Tuple,
    )
    const measured = measurePolyhedron(asDefinition(vertices, solid.faces.map((face) => [...face])))
    const expected = expectedVolume('cube', edgeLength(solid))

    assert.ok(Math.abs(measured.volume - expected) < 1e-6)
    assert.ok(Math.abs(measured.signedVolume - expected) < 1e-6)
    assert.ok(Math.abs(measured.centroid[0] - shift[0]) < 1e-6)
    assert.ok(Math.abs(measured.centroid[1] - shift[1]) < 1e-6)
    assert.ok(Math.abs(measured.centroid[2] - shift[2]) < 1e-6)
  })

  it('rejects an out-of-range vertex index', () => {
    const solid = PLATONIC_SOLIDS.tetrahedron
    const faces = solid.faces.map((face) => [...face])
    faces[0] = [0, 1, 99]

    assert.throws(
      () => measurePolyhedron(asDefinition(solid.vertices, faces)),
      (error: unknown) =>
        error instanceof PolyhedronMeasureError &&
        error.message.includes('invalid vertex index'),
    )
  })

  it('rejects a degenerate face', () => {
    assert.throws(
      () =>
        measurePolyhedron(
          asDefinition(
            [
              [0, 0, 0],
              [1, 0, 0],
              [2, 0, 0],
              [0, 1, 0],
            ],
            [
              [0, 1, 2],
              [0, 1, 3],
              [1, 2, 3],
              [2, 0, 3],
            ],
          ),
        ),
      PolyhedronMeasureError,
    )
  })
})
