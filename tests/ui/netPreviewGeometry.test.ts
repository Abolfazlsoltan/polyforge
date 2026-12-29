import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { generateGlueTabs } from '../../src/core/nets/glueTabs.ts'
import { unfoldPolyhedron } from '../../src/core/nets/unfoldPolyhedron.ts'
import { PLATONIC_SOLIDS } from '../../src/core/polyhedra/platonicSolids.ts'
import {
  calculateNetViewBox,
  panNetViewBox,
  zoomNetViewBox,
} from '../../src/ui/netPreviewGeometry.ts'

function getTetrahedronData() {
  const result = unfoldPolyhedron(PLATONIC_SOLIDS.tetrahedron)
  assert.equal(result.status, 'success')
  if (result.status !== 'success') throw new Error('Expected non-overlapping tetrahedron net')
  const tabs = generateGlueTabs(result.net)
  assert.equal(tabs.status, 'success')
  if (tabs.status !== 'success') throw new Error('Expected valid tetrahedron glue tabs')
  return { net: result.net, tabs: tabs.tabs }
}

describe('calculateNetViewBox', () => {
  it('includes canonical face vertices and glue-tab outlines with padding', () => {
    const { net, tabs } = getTetrahedronData()
    const box = calculateNetViewBox(net, tabs, 0.1)
    const allX = [
      ...net.faces.flatMap((face) => face.vertices.map((vertex) => vertex.position[0])),
      ...tabs.flatMap((tab) => tab.outline.map((point) => point[0])),
    ]
    const allY = [
      ...net.faces.flatMap((face) => face.vertices.map((vertex) => vertex.position[1])),
      ...tabs.flatMap((tab) => tab.outline.map((point) => point[1])),
    ]
    assert.ok(box.x < Math.min(...allX))
    assert.ok(box.y < Math.min(...allY))
    assert.ok(box.x + box.width > Math.max(...allX))
    assert.ok(box.y + box.height > Math.max(...allY))
  })

  it('rejects invalid padding and non-finite coordinates', () => {
    const { net } = getTetrahedronData()
    assert.throws(() => calculateNetViewBox(net, [], -0.1), /padding ratio/)
    const invalid = {
      ...net,
      faces: net.faces.map((face, faceIndex) => faceIndex === 0
        ? {
            ...face,
            vertices: face.vertices.map((vertex, index) => index === 0
              ? { ...vertex, position: [Number.NaN, 0] as const }
              : vertex),
          }
        : face),
    }
    assert.throws(() => calculateNetViewBox(invalid), /non-finite/)
  })
})

describe('zoomNetViewBox', () => {
  it('keeps the anchor at the same relative location', () => {
    const start = { x: -2, y: -3, width: 10, height: 8 }
    const anchor = { x: 3, y: 1 }
    const next = zoomNetViewBox(start, anchor, 0.5)
    assert.equal(next.width, 5)
    assert.equal(next.height, 4)
    assert.equal((anchor.x - next.x) / next.width, (anchor.x - start.x) / start.width)
    assert.equal((anchor.y - next.y) / next.height, (anchor.y - start.y) / start.height)
  })

  it('rejects invalid scale factors and bounds', () => {
    assert.throws(() => zoomNetViewBox({ x: 0, y: 0, width: 0, height: 1 }, { x: 0, y: 0 }, 1))
    assert.throws(() => zoomNetViewBox({ x: 0, y: 0, width: 1, height: 1 }, { x: 0, y: 0 }, 0))
  })
})

describe('panNetViewBox', () => {
  it('moves the visible content with the pointer delta', () => {
    const start = { x: 0, y: 0, width: 100, height: 50 }
    const next = panNetViewBox(start, 20, -10, 200, 100)
    assert.deepEqual(next, { x: -10, y: 5, width: 100, height: 50 })
  })

  it('rejects invalid viewport dimensions', () => {
    assert.throws(() => panNetViewBox(
      { x: 0, y: 0, width: 1, height: 1 },
      1,
      1,
      0,
      10,
    ))
  })
})


describe('clientPointToNetPoint', () => {
  it('accounts for horizontal letterboxing in a wide viewport', () => {
    const point = clientPointToNetPoint(
      250,
      100,
      { left: 50, top: 50, width: 400, height: 100 },
      { x: 0, y: 0, width: 10, height: 10 },
    )
    assert.deepEqual(point, { x: 5, y: 5 })
  })

  it('accounts for vertical letterboxing in a tall viewport', () => {
    const point = clientPointToNetPoint(
      100,
      250,
      { left: 50, top: 50, width: 100, height: 400 },
      { x: -5, y: -5, width: 10, height: 10 },
    )
    assert.deepEqual(point, { x: 0, y: 0 })
  })

  it('rejects invalid viewport dimensions', () => {
    assert.throws(() => clientPointToNetPoint(
      0,
      0,
      { left: 0, top: 0, width: 0, height: 10 },
      { x: 0, y: 0, width: 1, height: 1 },
    ))
  })
})
