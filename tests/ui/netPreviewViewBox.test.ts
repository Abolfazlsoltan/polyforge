import test from 'node:test'
import assert from 'node:assert/strict'
import { getNetPreviewContentRect, netPreviewScreenToWorld, panNetPreviewByPixels, zoomNetPreviewAtPointer, type NetPreviewViewBox, type NetPreviewViewport } from '../../src/ui/netPreview/viewBox.ts'
const square: NetPreviewViewBox = { x: 0, y: 0, width: 100, height: 100 }
const viewport: NetPreviewViewport = { left: 10, top: 20, width: 400, height: 300 }
test('content rect excludes horizontal letterboxing', () => assert.deepEqual(getNetPreviewContentRect(square, viewport), { left: 60, top: 20, width: 300, height: 300 }))
test('content rect excludes vertical letterboxing', () => assert.deepEqual(getNetPreviewContentRect({ x: -20, y: -10, width: 200, height: 100 }, { left: 5, top: 7, width: 300, height: 500 }), { left: 5, top: 182, width: 300, height: 150 }))
test('screen top maps to Cartesian +Y and bottom to -Y', () => {
  assert.deepEqual(netPreviewScreenToWorld({ x: 60, y: 20 }, square, viewport), { x: 0, y: 100 })
  assert.deepEqual(netPreviewScreenToWorld({ x: 360, y: 320 }, square, viewport), { x: 100, y: 0 })
  assert.equal(netPreviewScreenToWorld({ x: 30, y: 100 }, square, viewport), null)
})
test('pointer-anchored zoom preserves Cartesian world point', () => {
  const pointer = { x: 210, y: 170 }, before = netPreviewScreenToWorld(pointer, square, viewport)
  assert.ok(before)
  const zoomed = zoomNetPreviewAtPointer(square, viewport, pointer, 0.5), after = netPreviewScreenToWorld(pointer, zoomed, viewport)
  assert.ok(after); assert.ok(Math.abs(after.x - before.x) < 1e-10); assert.ok(Math.abs(after.y - before.y) < 1e-10)
})
test('pan follows screen drag and retains Cartesian orientation', () => assert.deepEqual(panNetPreviewByPixels(square, viewport, 30, -15), { x: -10, y: -5, width: 100, height: 100 }))
test('invalid dimensions and letterbox zoom pointers are rejected', () => {
  assert.throws(() => getNetPreviewContentRect({ x: 0, y: 0, width: 0, height: 10 }, viewport), RangeError)
  assert.throws(() => zoomNetPreviewAtPointer(square, viewport, { x: 20, y: 40 }, 0.5), RangeError)
})
