import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  PLATONIC_SOLIDS,
  type PlatonicSolidId,
  type PolyhedronDefinition,
} from '../../src/core/polyhedra/platonicSolids.ts'
import {
  buildFaceAdjacency,
  findNetOverlaps,
  unfoldPolyhedron,
  type UnfoldedFace,
  type Vector2Tuple,
} from '../../src/core/nets/unfoldPolyhedron.ts'
import { generateGlueTabs } from '../../src/core/nets/glueTabs.ts'
import { computeNetBounds } from '../../src/core/nets/netLayout.ts'

const COUNTS: Record<PlatonicSolidId, { vertices: number; edges: number; faces: number }> = {
  tetrahedron: { vertices: 4, edges: 6, faces: 4 },
  cube: { vertices: 8, edges: 12, faces: 6 },
  octahedron: { vertices: 6, edges: 12, faces: 8 },
  dodecahedron: { vertices: 20, edges: 30, faces: 12 },
  icosahedron: { vertices: 12, edges: 30, faces: 20 },
}

function distance3(
  first: readonly [number, number, number],
  second: readonly [number, number, number],
): number {
  return Math.hypot(
    first[0] - second[0],
    first[1] - second[1],
    first[2] - second[2],
  )
}

function distance2(first: Vector2Tuple, second: Vector2Tuple): number {
  return Math.hypot(first[0] - second[0], first[1] - second[1])
}

function polygon(
  faceIndex: number,
  points: readonly Vector2Tuple[],
): UnfoldedFace {
  return {
    sourceFaceIndex: faceIndex,
    vertices: points.map((position, index) => ({
      sourceVertexIndex: index,
      position,
    })),
  }
}

function withFaces(
  solid: PolyhedronDefinition,
  faces: readonly (readonly number[])[],
): PolyhedronDefinition {
  return { ...solid, faces }
}

describe('buildFaceAdjacency', () => {
  for (const id of Object.keys(PLATONIC_SOLIDS) as PlatonicSolidId[]) {
    it('builds the canonical edge graph for ' + id, () => {
      const solid = PLATONIC_SOLIDS[id]
      const adjacency = buildFaceAdjacency(solid)
      assert.equal(adjacency.length, COUNTS[id].edges)
      assert.ok(adjacency.every((edge) => edge.faceA !== edge.faceB))
      assert.ok(adjacency.every((edge) => edge.edge[0] < edge.edge[1]))
    })
  }
})

describe('unfoldPolyhedron', () => {
  for (const id of Object.keys(PLATONIC_SOLIDS) as PlatonicSolidId[]) {
    it('unfolds ' + id + ' with a connected spanning tree and preserved edge lengths', () => {
      const solid = PLATONIC_SOLIDS[id]
      const result = unfoldPolyhedron(solid)
      assert.notEqual(result.status, 'unsupported', result.status === 'unsupported' ? result.reason : '')

      if (result.status === 'unsupported') return
      const { net } = result
      assert.equal(net.faces.length, COUNTS[id].faces)
      assert.equal(net.hinges.length, COUNTS[id].faces - 1)
      assert.equal(new Set(net.faces.map((face) => face.sourceFaceIndex)).size, COUNTS[id].faces)

      for (const face of net.faces) {
        const source = solid.faces[face.sourceFaceIndex]
        assert.ok(source)
        assert.equal(face.vertices.length, source.length)

        for (let index = 0; index < face.vertices.length; index += 1) {
          const first = face.vertices[index]
          const second = face.vertices[(index + 1) % face.vertices.length]
          const expected = distance3(
            solid.vertices[first.sourceVertexIndex],
            solid.vertices[second.sourceVertexIndex],
          )
          const actual = distance2(first.position, second.position)
          assert.ok(
            Math.abs(actual - expected) <= net.tolerance * 4,
            id + ' face ' + face.sourceFaceIndex + ' edge ' + index + ' length mismatch',
          )
        }
      }

      for (const hinge of net.hinges) {
        const parent = net.faces.find((face) => face.sourceFaceIndex === hinge.parentFaceIndex)
        const child = net.faces.find((face) => face.sourceFaceIndex === hinge.childFaceIndex)
        assert.ok(parent && child)
        for (const vertexIndex of hinge.edge) {
          const parentPoint = parent.vertices.find((vertex) => vertex.sourceVertexIndex === vertexIndex)
          const childPoint = child.vertices.find((vertex) => vertex.sourceVertexIndex === vertexIndex)
          assert.ok(parentPoint && childPoint)
          assert.ok(distance2(parentPoint.position, childPoint.position) <= net.tolerance * 4)
        }
      }
    })
  }

  it('accepts a different valid root face', () => {
    const solid = PLATONIC_SOLIDS.cube
    const result = unfoldPolyhedron(solid, { rootFaceIndex: 4 })
    assert.notEqual(result.status, 'unsupported', result.status === 'unsupported' ? result.reason : '')
    if (result.status !== 'unsupported') {
      assert.equal(result.net.rootFaceIndex, 4)
      assert.equal(result.net.hinges.length, solid.faces.length - 1)
    }
  })

  it('returns an explicit unsupported result for an invalid root face', () => {
    const result = unfoldPolyhedron(PLATONIC_SOLIDS.cube, { rootFaceIndex: 99 })
    assert.equal(result.status, 'unsupported')
    if (result.status === 'unsupported') {
      assert.match(result.reason, /Root face index/)
    }
  })

  it('returns an explicit unsupported result for an out-of-range index', () => {
    const solid = PLATONIC_SOLIDS.tetrahedron
    const invalid = withFaces(solid, [[0, 1, 99], ...solid.faces.slice(1)])
    const result = unfoldPolyhedron(invalid)
    assert.equal(result.status, 'unsupported')
    if (result.status === 'unsupported') assert.match(result.reason, /invalid vertex index/)
  })

  it('returns an explicit unsupported result for an open mesh', () => {
    const solid = PLATONIC_SOLIDS.cube
    const invalid = withFaces(solid, solid.faces.slice(1))
    const result = unfoldPolyhedron(invalid)
    assert.equal(result.status, 'unsupported')
    if (result.status === 'unsupported') assert.match(result.reason, /exactly two are required/)
  })

  it('returns an explicit unsupported result for inconsistent face winding', () => {
    const solid = PLATONIC_SOLIDS.tetrahedron
    const faces = solid.faces.map((face) => [...face])
    faces[0] = [...faces[0]].reverse()
    const result = unfoldPolyhedron(withFaces(solid, faces))
    assert.equal(result.status, 'unsupported')
    if (result.status === 'unsupported') assert.match(result.reason, /winding/)
  })

  it('returns an explicit unsupported result for a non-planar face', () => {
    const solid = PLATONIC_SOLIDS.cube
    const vertices = solid.vertices.map((vertex) => [...vertex] as [number, number, number])
    vertices[2][2] += 0.1
    const changed = { ...solid, vertices }
    const result = unfoldPolyhedron(changed)
    assert.equal(result.status, 'unsupported')
  })

  it('rejects a non-positive tolerance', () => {
    const result = unfoldPolyhedron(PLATONIC_SOLIDS.cube, { tolerance: 0 })
    assert.equal(result.status, 'unsupported')
    if (result.status === 'unsupported') assert.match(result.reason, /Tolerance/)
  })
})

describe('findNetOverlaps', () => {
  const first = polygon(0, [[0, 0], [2, 0], [2, 2], [0, 2]])

  it('detects a positive-area intersection', () => {
    const second = polygon(1, [[1, 1], [3, 1], [3, 3], [1, 3]])
    assert.deepEqual(findNetOverlaps([first, second], 1e-9), [{ faceA: 0, faceB: 1 }])
  })

  it('allows polygons that share only an edge', () => {
    const adjacent = polygon(1, [[2, 0], [4, 0], [4, 2], [2, 2]])
    assert.deepEqual(findNetOverlaps([first, adjacent], 1e-9), [])
  })

  it('allows polygons that only touch at one point', () => {
    const touching = polygon(1, [[2, 2], [4, 2], [4, 4], [2, 4]])
    assert.deepEqual(findNetOverlaps([first, touching], 1e-9), [])
  })

  it('returns an explicit pair for a contained face', () => {
    const inner = polygon(1, [[0.5, 0.5], [1, 0.5], [1, 1], [0.5, 1]])
    assert.deepEqual(findNetOverlaps([first, inner], 1e-9), [{ faceA: 0, faceB: 1 }])
  })

  it('rejects an invalid overlap tolerance', () => {
    assert.throws(() => findNetOverlaps([first], 0), /tolerance/i)
  })
})

describe('computeNetBounds', () => {
  it('rejects an empty net', () => {
    const empty = {
      solidId: 'tetrahedron' as const,
      solidName: 'Tetrahedron',
      rootFaceIndex: 0,
      tolerance: 1e-8,
      faces: [],
      hinges: [],
    }
    assert.throws(() => computeNetBounds(empty), /no points/)
  })

  it('rejects non-finite coordinates', () => {
    const net = {
      solidId: 'tetrahedron' as const,
      solidName: 'Tetrahedron',
      rootFaceIndex: 0,
      tolerance: 1e-8,
      faces: [polygon(0, [[0, 0], [1, 0], [0, Number.NaN]])],
      hinges: [],
    }
    assert.throws(() => computeNetBounds(net), /non-finite/)
  })

  it('computes a padded view box for a real tetrahedron net', () => {
    const result = unfoldPolyhedron(PLATONIC_SOLIDS.tetrahedron)
    assert.equal(result.status, 'success')
    if (result.status !== 'success') return

    const bounds = computeNetBounds(result.net)
    assert.ok(bounds.width > 0)
    assert.ok(bounds.height > 0)
    assert.ok(bounds.padding > 0)
    assert.match(bounds.viewBox, /^-?[0-9.]+ -?[0-9.]+ [0-9.]+ [0-9.]+$/)

    // Content must lie strictly inside the padded bounds.
    for (const face of result.net.faces) {
      for (const vertex of face.vertices) {
        assert.ok(vertex.position[0] > bounds.minX)
        assert.ok(vertex.position[0] < bounds.maxX)
        assert.ok(vertex.position[1] > bounds.minY)
        assert.ok(vertex.position[1] < bounds.maxY)
      }
    }
  })

  it('expands the bounds when glue tabs are included', () => {
    const result = unfoldPolyhedron(PLATONIC_SOLIDS.tetrahedron)
    assert.equal(result.status, 'success')
    if (result.status !== 'success') return

    const tabResult = generateGlueTabs(result.net)
    assert.notEqual(tabResult.status, 'unsupported')
    if (tabResult.status === 'unsupported') return

    const without = computeNetBounds(result.net, undefined, { padding: 0 })
    const withTabs = computeNetBounds(result.net, tabResult.tabs, { padding: 0 })

    assert.ok(withTabs.width >= without.width)
    assert.ok(withTabs.height >= without.height)
    assert.ok(withTabs.minX <= without.minX)
    assert.ok(withTabs.maxX >= without.maxX)
  })

  it('respects an explicit absolute padding', () => {
    const result = unfoldPolyhedron(PLATONIC_SOLIDS.cube)
    assert.notEqual(result.status, 'unsupported')
    if (result.status === 'unsupported') return

    const zero = computeNetBounds(result.net, undefined, { padding: 0 })
    const padded = computeNetBounds(result.net, undefined, { padding: 1.5 })

    assert.ok(Math.abs(padded.width - (zero.width + 3)) < 1e-9)
    assert.ok(Math.abs(padded.height - (zero.height + 3)) < 1e-9)
    assert.equal(padded.padding, 1.5)
  })
})
