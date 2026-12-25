import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  PLATONIC_SOLIDS,
  type PlatonicSolidId,
} from '../../src/core/polyhedra/platonicSolids.ts'
import { generateGlueTabs } from '../../src/core/nets/glueTabs.ts'
import { unfoldPolyhedron } from '../../src/core/nets/unfoldPolyhedron.ts'

function getTetrahedronNet() {
  const result = unfoldPolyhedron(PLATONIC_SOLIDS.tetrahedron)
  assert.equal(result.status, 'success', result.status === 'unsupported' ? result.reason : '')
  if (result.status === 'unsupported' || result.status === 'overlap') {
    throw new Error('The tetrahedron sample net must not overlap')
  }
  return result.net
}

describe('generateGlueTabs', () => {
  it('creates one tab per cut edge and skips every hinge', () => {
    const net = getTetrahedronNet()
    const result = generateGlueTabs(net)

    assert.equal(result.status, 'success', result.status === 'unsupported' ? result.reason : '')
    if (result.status !== 'success') return

    assert.equal(result.tabs.length, 3)
    const hinges = new Set(net.hinges.map((hinge) => {
      const [first, second] = hinge.edge
      return first < second ? first + ':' + second : second + ':' + first
    }))

    for (const tab of result.tabs) {
      const [first, second] = tab.sourceEdge
      const key = first + ':' + second
      assert.equal(hinges.has(key), false)
      assert.ok(tab.width > 0)
      assert.equal(tab.outline.length, 4)
      assert.ok(tab.ownerFaceIndex >= 0)
    }
  })

  it('uses the lowest face index as the deterministic tab owner', () => {
    const net = getTetrahedronNet()
    const result = generateGlueTabs(net)
    assert.equal(result.status, 'success')
    if (result.status !== 'success') return

    for (const tab of result.tabs) {
      const owners = net.faces
        .filter((face) =>
          face.vertices.some((vertex, index) => {
            const next = face.vertices[(index + 1) % face.vertices.length]
            const [a, b] = tab.sourceEdge
            return (
              (vertex.sourceVertexIndex === a && next.sourceVertexIndex === b) ||
              (vertex.sourceVertexIndex === b && next.sourceVertexIndex === a)
            )
          }),
        )
        .map((face) => face.sourceFaceIndex)
        .sort((a, b) => a - b)
      assert.equal(tab.ownerFaceIndex, owners[0])
    }
  })

  it('reports collisions instead of silently returning collided tabs', () => {
    const net = getTetrahedronNet()
    const result = generateGlueTabs(net, { widthRatio: 0.5, insetRatio: 0 })

    assert.ok(result.status === 'success' || result.status === 'collision')
    if (result.status === 'collision') {
      assert.ok(result.collisions.length > 0)
      for (const collision of result.collisions) {
        assert.ok(collision.tabIndex >= 0)
        assert.ok(collision.ownerFaceIndex >= 0)
      }
    } else {
      // If the geometry does not collide at this width, every emitted tab is still valid.
      assert.equal(result.collisions.length, 0)
    }
  })

  it('rejects invalid width and inset ratios', () => {
    const net = getTetrahedronNet()
    assert.equal(generateGlueTabs(net, { widthRatio: 0 }).status, 'unsupported')
    assert.equal(generateGlueTabs(net, { widthRatio: 0.8 }).status, 'unsupported')
    assert.equal(generateGlueTabs(net, { insetRatio: 0.5 }).status, 'unsupported')
  })

  it('refuses to add tabs to an overlapping face layout', () => {
    const net = getTetrahedronNet()
    const hinge = net.hinges.find((item) => item.childFaceIndex === 1)
    const child = net.faces.find((face) => face.sourceFaceIndex === 1)
    assert.ok(hinge && child)

    const [edgeStart, edgeEnd] = hinge.edge
    const start = child.vertices.find((vertex) => vertex.sourceVertexIndex === edgeStart)?.position
    const end = child.vertices.find((vertex) => vertex.sourceVertexIndex === edgeEnd)?.position
    assert.ok(start && end)

    const dx = end[0] - start[0]
    const dy = end[1] - start[1]
    const lengthSquared = dx * dx + dy * dy
    const reflectedChild = {
      ...child,
      vertices: child.vertices.map((vertex) => {
        const px = vertex.position[0] - start[0]
        const py = vertex.position[1] - start[1]
        const projection = (px * dx + py * dy) / lengthSquared
        const nearestX = start[0] + projection * dx
        const nearestY = start[1] + projection * dy
        return {
          ...vertex,
          position: [
            2 * nearestX - vertex.position[0],
            2 * nearestY - vertex.position[1],
          ] as const,
        }
      }),
    }
    const overlappedNet = {
      ...net,
      faces: net.faces.map((face) =>
        face.sourceFaceIndex === reflectedChild.sourceFaceIndex ? reflectedChild : face,
      ),
    }

    const result = generateGlueTabs(overlappedNet)
    assert.equal(result.status, 'unsupported')
    if (result.status === 'unsupported') {
      assert.match(result.reason, /overlapping faces/)
    }
  })

  it('supports generation for each canonical solid whenever the chosen net is non-overlapping', () => {
    for (const id of Object.keys(PLATONIC_SOLIDS) as PlatonicSolidId[]) {
      const unfolded = unfoldPolyhedron(PLATONIC_SOLIDS[id])
      assert.notEqual(unfolded.status, 'unsupported', id)
      if (unfolded.status !== 'success') continue

      const result = generateGlueTabs(unfolded.net)
      assert.notEqual(result.status, 'unsupported', id)
      if (result.status !== 'unsupported') {
        assert.equal(result.tabs.length, PLATONIC_SOLIDS[id].faces.reduce(
          (sum, face) => sum + face.length,
          0,
        ) / 2 - unfolded.net.hinges.length)
      }
    }
  })
})
