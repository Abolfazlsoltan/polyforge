import test from 'node:test'
import assert from 'node:assert/strict'
import {
  getNetPreviewContentRect,
  netPreviewScreenToWorld,
  panNetPreviewByPixels,
  zoomNetPreviewAtPointer,
  type NetPreviewViewBox,
  type NetPreviewViewport,
} from '../../src/ui/netPreview/viewBox.ts'

const square: NetPreviewViewBox = { x: 0, y: 0, width: 100, height: 100 }
const wideViewport: NetPreviewViewport = { left: 10, top: 20, width: 400, height: 300 }

test('content rect excludes horizontal letterboxing for a square net in a wide viewport', () => {
  assert.deepEqual(getNetPreviewContentRect(square, wideViewport), {
    left: 60,
    top: 20,
    width: 300,
    height: 300,
  })
})

test('content rect excludes vertical letterboxing for a wide net in a tall viewport', () => {
  const viewBox = { x: -20, y: -10, width: 200, height: 100 }
  const viewport = { left: 5, top: 7, width: 300, height: 500 }
  assert.deepEqual(getNetPreviewContentRect(viewBox, viewport), {
    left: 5,
    top: 182,
    width: 300,
    height: 150,
  })
})

test('screen-to-world maps SVG top to Cartesian +Y and bottom to -Y', () => {
  // Top of content (screen y=20) maps to maximum Cartesian Y
  assert.deepEqual(netPreviewScreenToWorld({ x: 60, y: 20 }, square, wideViewport), {
    x: 0,
    y: 100,
  })
  // Bottom of content (screen y=320) maps to minimum Cartesian Y
  assert.deepEqual(netPreviewScreenToWorld({ x: 360, y: 320 }, square, wideViewport), {
    x: 100,
    y: 0,
  })
  assert.equal(netPreviewScreenToWorld({ x: 30, y: 100 }, square, wideViewport), null)
})

test('pointer-anchored zoom preserves the Cartesian world point beneath the pointer', () => {
  const pointer = { x: 210, y: 170 }
  const before = netPreviewScreenToWorld(pointer, square, wideViewport)
  assert.ok(before)
  const zoomed = zoomNetPreviewAtPointer(square, wideViewport, pointer, 0.5)
  const after = netPreviewScreenToWorld(pointer, zoomed, wideViewport)
  assert.ok(after)
  assert.ok(Math.abs(after.x - before.x) < 1e-10)
  assert.ok(Math.abs(after.y - before.y) < 1e-10)
})

test('pan moves the visible drawing with the pointer and retains Cartesian orientation', () => {
  // Positive screen deltaY (down) decreases Cartesian Y (moves content up relative to pointer)
  const moved = panNetPreviewByPixels(square, wideViewport, 30, -15)
  assert.deepEqual(moved, { x: -10, y: -5, width: 100, height: 100 })
})

test('invalid dimensions and zoom pointers in letterbox space are rejected', () => {
  assert.throws(
    () => getNetPreviewContentRect({ x: 0, y: 0, width: 0, height: 10 }, wideViewport),
    RangeError,
  )
  assert.throws(
    () => zoomNetPreviewAtPointer(square, wideViewport, { x: 20, y: 40 }, 0.5),
    RangeError,
  )
})
