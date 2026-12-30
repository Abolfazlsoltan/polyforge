import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { PLATONIC_SOLIDS } from '../../src/core/polyhedra/platonicSolids.ts'
import { generateGlueTabs } from '../../src/core/nets/glueTabs.ts'
import {
  classifyNetEdges,
  computeFaceCentroids,
  computeNetBounds,
} from '../../src/core/nets/netLayout.ts'
import { unfoldPolyhedron } from '../../src/core/nets/unfoldPolyhedron.ts'

describe('computeNetBounds', () => {
  it('returns a padded viewBox that contains every face vertex of a tetrahedron', () => {
    const result = unfoldPolyhedron(PLATONIC_SOLIDS.tetrahedron)
    assert.notEqual(result.status, 'unsupported')
    if (result.status === 'unsupported') return

    const bounds = computeNetBounds(result.net)
    assert.ok(bounds.width > 0 && bounds.height > 0)
    assert.ok(bounds.padding > 0)
    assert.match(bounds.viewBox, /^-?\d+(\.\d+)? -?\d+(\.\d+)? \d+(\.\d+)? \d+(\.\d+)?$/)

    for (const face of result.net.faces) {
      for (const vertex of face.vertices) {
        const [x, y] = vertex.position
        assert.ok(x >= bounds.minX && x <= bounds.maxX)
        assert.ok(y >= bounds.minY && y <= bounds.maxY)
      }
    }
  })

  it('expands the bounds when glue tabs are supplied', () => {
    const result = unfoldPolyhedron(PLATONIC_SOLIDS.tetrahedron)
    assert.equal(result.status, 'success')
    if (result.status !== 'success') return

    const without = computeNetBounds(result.net, undefined, { padding: 0 })
    const tabs = generateGlueTabs(result.net)
    assert.equal(tabs.status, 'success')
    if (tabs.status !== 'success') return

    const withTabs = computeNetBounds(result.net, tabs.tabs, { padding: 0 })
    assert.ok(withTabs.width >= without.width)
    assert.ok(withTabs.height >= without.height)
  })

  it('rejects an empty net', () => {
    const result = unfoldPolyhedron(PLATONIC_SOLIDS.tetrahedron)
    assert.notEqual(result.status, 'unsupported')
    if (result.status === 'unsupported') return
    const empty = { ...result.net, faces: [] }
    assert.throws(() => computeNetBounds(empty), /no points/)
  })
})

describe('computeFaceCentroids', () => {
  it('returns one centroid per face inside the face bounding box', () => {
    const result = unfoldPolyhedron(PLATONIC_SOLIDS.cube)
    assert.notEqual(result.status, 'unsupported')
    if (result.status === 'unsupported') return

    const centroids = computeFaceCentroids(result.net)
    assert.equal(centroids.length, result.net.faces.length)

    for (const { sourceFaceIndex, centroid } of centroids) {
      const face = result.net.faces.find((f) => f.sourceFaceIndex === sourceFaceIndex)
      assert.ok(face)
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const v of face.vertices) {
        minX = Math.min(minX, v.position[0])
        minY = Math.min(minY, v.position[1])
        maxX = Math.max(maxX, v.position[0])
        maxY = Math.max(maxY, v.position[1])
      }
      assert.ok(centroid[0] >= minX && centroid[0] <= maxX)
      assert.ok(centroid[1] >= minY && centroid[1] <= maxY)
    }
  })
})

describe('classifyNetEdges', () => {
  it('partitions edges into hinges and cuts for a tetrahedron', () => {
    const result = unfoldPolyhedron(PLATONIC_SOLIDS.tetrahedron)
    assert.equal(result.status, 'success')
    if (result.status !== 'success') return

    const { hinges, cuts } = classifyNetEdges(result.net)
    assert.equal(hinges.length, result.net.hinges.length)
    assert.equal(hinges.length + cuts.length, 6) // tetrahedron has 6 edges
    assert.ok(hinges.every((e) => e.kind === 'hinge'))
    assert.ok(cuts.every((e) => e.kind === 'cut'))

    const hingeKeys = new Set(hinges.map((e) => e.edge[0] + ':' + e.edge[1]))
    for (const hinge of result.net.hinges) {
      const key = Math.min(...hinge.edge) + ':' + Math.max(...hinge.edge)
      assert.ok(hingeKeys.has(key))
    }
  })
})
