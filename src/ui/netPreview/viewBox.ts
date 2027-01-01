export interface NetPreviewViewBox {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}
export interface NetPreviewViewport {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}
export interface NetPreviewPoint { readonly x: number; readonly y: number }
export interface NetPreviewContentRect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}
function assertViewBox(v: NetPreviewViewBox): void {
  if (![v.x, v.y, v.width, v.height].every(Number.isFinite) || v.width <= 0 || v.height <= 0)
    throw new RangeError('Net preview viewBox must have finite coordinates and positive dimensions')
}
function assertViewport(v: NetPreviewViewport): void {
  if (![v.left, v.top, v.width, v.height].every(Number.isFinite) || v.width <= 0 || v.height <= 0)
    throw new RangeError('Net preview viewport must have finite coordinates and positive dimensions')
}
export function getNetPreviewContentRect(viewBox: NetPreviewViewBox, viewport: NetPreviewViewport): NetPreviewContentRect {
  assertViewBox(viewBox); assertViewport(viewport)
  const scale = Math.min(viewport.width / viewBox.width, viewport.height / viewBox.height)
  const width = viewBox.width * scale, height = viewBox.height * scale
  return { left: viewport.left + (viewport.width - width) / 2, top: viewport.top + (viewport.height - height) / 2, width, height }
}
/** Convert screen coordinates to Cartesian net coordinates (+Y points upward). */
export function netPreviewScreenToWorld(point: NetPreviewPoint, viewBox: NetPreviewViewBox, viewport: NetPreviewViewport): NetPreviewPoint | null {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) throw new RangeError('Pointer coordinates must be finite')
  const content = getNetPreviewContentRect(viewBox, viewport)
  const rx = (point.x - content.left) / content.width, ry = (point.y - content.top) / content.height
  if (rx < 0 || rx > 1 || ry < 0 || ry > 1) return null
  return { x: viewBox.x + rx * viewBox.width, y: viewBox.y + (1 - ry) * viewBox.height }
}
/** Zoom around a pointer while preserving its Cartesian world coordinate. */
export function zoomNetPreviewAtPointer(viewBox: NetPreviewViewBox, viewport: NetPreviewViewport, pointer: NetPreviewPoint, factor: number, minWidth = 0.001, maxWidth = 1_000_000): NetPreviewViewBox {
  assertViewBox(viewBox); assertViewport(viewport)
  if (![factor, minWidth, maxWidth].every(Number.isFinite) || factor <= 0 || minWidth <= 0 || maxWidth < minWidth)
    throw new RangeError('Zoom factor and width limits must be finite and positive')
  const anchor = netPreviewScreenToWorld(pointer, viewBox, viewport)
  if (!anchor) throw new RangeError('Zoom pointer must be inside the rendered SVG content')
  const width = Math.min(maxWidth, Math.max(minWidth, viewBox.width * factor))
  const height = width * viewBox.height / viewBox.width
  const content = getNetPreviewContentRect(viewBox, viewport)
  const rx = (pointer.x - content.left) / content.width, ry = (pointer.y - content.top) / content.height
  return { x: anchor.x - rx * width, y: anchor.y - (1 - ry) * height, width, height }
}
/** Pan by screen pixels while preserving Cartesian orientation. */
export function panNetPreviewByPixels(viewBox: NetPreviewViewBox, viewport: NetPreviewViewport, deltaX: number, deltaY: number): NetPreviewViewBox {
  assertViewBox(viewBox); assertViewport(viewport)
  if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) throw new RangeError('Pan deltas must be finite')
  const content = getNetPreviewContentRect(viewBox, viewport)
  return { x: viewBox.x - deltaX / content.width * viewBox.width, y: viewBox.y + deltaY / content.height * viewBox.height, width: viewBox.width, height: viewBox.height }
}
