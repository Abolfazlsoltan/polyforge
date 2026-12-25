import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { PLATONIC_SOLIDS } from '../../src/core/polyhedra/platonicSolids.ts'
import { createTriangleToFaceMap, createUniqueEdges } from '../../src/viewer/selectionMapping.ts'

describe('viewer selection mapping', () => {
  it('maps fan-triangulated triangles to their original polygon faces', () => {
    const faces = [
      [0, 1, 2],
      [0, 2, 3, 4],
      [1, 2, 4, 5, 6],
    ]

    assert.deepEqual(createTriangleToFaceMap(faces), [0, 1, 1, 2, 2, 2])
  })

  it('returns each undirected edge once, even when shared by two faces', () => {
    const faces = [
      [0, 1, 2],
      [2, 1, 3],
    ]

    assert.deepEqual(createUniqueEdges(faces), [
      [0, 1],
      [1, 2],
      [0, 2],
      [1, 3],
      [2, 3],
    ])
  })

  it('rejects faces with fewer than three vertices', () => {
    assert.throws(() => createTriangleToFaceMap([[0, 1]]), RangeError)
    assert.throws(() => createUniqueEdges([[0, 1]]), RangeError)
  })

  it('rejects repeated or invalid vertex indices', () => {
    assert.throws(() => createTriangleToFaceMap([[0, 1, 1]]), RangeError)
    assert.throws(() => createUniqueEdges([[0, -1, 2]]), RangeError)
    assert.throws(() => createUniqueEdges([[0, 1.5, 2]]), RangeError)
  })
})


describe('selection mapping for canonical solids', () => {
  const expectedEdgeCounts = {
    tetrahedron: 6,
    cube: 12,
    octahedron: 12,
    dodecahedron: 30,
    icosahedron: 30,
  } as const

  it('keeps face triangles and unique edges aligned for all five Platonic solids', () => {
    for (const solid of Object.values(PLATONIC_SOLIDS)) {
      const triangleMap = createTriangleToFaceMap(solid.faces)
      const edges = createUniqueEdges(solid.faces)
      const expectedTriangleMap = solid.faces.flatMap((face, faceIndex) =>
        Array.from({ length: face.length - 2 }, () => faceIndex),
      )
      const expectedEdges = new Set(
        solid.faces.flatMap((face) =>
          face.map((vertex, index) => {
            const next = face[(index + 1) % face.length]
            return vertex < next ? vertex + ':' + next : next + ':' + vertex
          }),
        ),
      )
      const actualEdges = new Set(
        edges.map(([first, second]) =>
          first < second ? first + ':' + second : second + ':' + first,
        ),
      )

      assert.deepEqual(triangleMap, expectedTriangleMap, solid.id + ' face mapping')
      assert.equal(actualEdges.size, edges.length, solid.id + ' unique edges')
      assert.deepEqual([...actualEdges].sort(), [...expectedEdges].sort(), solid.id + ' edge mapping')
      assert.equal(edges.length, expectedEdgeCounts[solid.id], solid.id + ' edge count')
    }
  })
})
