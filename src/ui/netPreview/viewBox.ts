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

export interface NetPreviewPoint {
  readonly x: number
  readonly y: number
}

export interface NetPreviewContentRect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

function assertViewBox(viewBox: NetPreviewViewBox): void {
  if (
    !Number.isFinite(viewBox.x) ||
    !Number.isFinite(viewBox.y) ||
    !Number.isFinite(viewBox.width) ||
    !Number.isFinite(viewBox.height) ||
    viewBox.width <= 0 ||
    viewBox.height <= 0
  ) {
    throw new RangeError('Net preview viewBox must have finite coordinates and positive dimensions')
  }
}

function assertViewport(viewport: NetPreviewViewport): void {
  if (
    !Number.isFinite(viewport.left) ||
    !Number.isFinite(viewport.top) ||
    !Number.isFinite(viewport.width) ||
    !Number.isFinite(viewport.height) ||
    viewport.width <= 0 ||
    viewport.height <= 0
  ) {
    throw new RangeError('Net preview viewport must have finite coordinates and positive dimensions')
  }
}

/**
 * Calculate the actual SVG drawing rectangle for preserveAspectRatio="xMidYMid meet".
 * This excludes the horizontal or vertical letterbox space around the viewBox.
 */
export function getNetPreviewContentRect(
  viewBox: NetPreviewViewBox,
  viewport: NetPreviewViewport,
): NetPreviewContentRect {
  assertViewBox(viewBox)
  assertViewport(viewport)

  const scale = Math.min(viewport.width / viewBox.width, viewport.height / viewBox.height)
  const width = viewBox.width * scale
  const height = viewBox.height * scale
  return {
    left: viewport.left + (viewport.width - width) / 2,
    top: viewport.top + (viewport.height - height) / 2,
    width,
    height,
  }
}

/**
 * Convert a client-space pointer position to Cartesian net/world coordinates.
 * Screen Y increases downward; Cartesian Y increases upward, so the top of the
 * rendered content maps to the maximum viewBox Y.
 */
export function netPreviewScreenToWorld(
  point: NetPreviewPoint,
  viewBox: NetPreviewViewBox,
  viewport: NetPreviewViewport,
): NetPreviewPoint | null {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError('Pointer coordinates must be finite')
  }

  const content = getNetPreviewContentRect(viewBox, viewport)
  const relativeX = (point.x - content.left) / content.width
  const relativeY = (point.y - content.top) / content.height
  if (relativeX < 0 || relativeX > 1 || relativeY < 0 || relativeY > 1) return null

  return {
    x: viewBox.x + relativeX * viewBox.width,
    y: viewBox.y + (1 - relativeY) * viewBox.height,
  }
}

/**
 * Zoom around a client-space pointer. The Cartesian world point beneath the
 * pointer remains fixed, even when the SVG viewport contains xMidYMid meet
 * letterboxing.
 */
export function zoomNetPreviewAtPointer(
  viewBox: NetPreviewViewBox,
  viewport: NetPreviewViewport,
  pointer: NetPreviewPoint,
  factor: number,
  minWidth = 0.001,
  maxWidth = 1_000_000,
): NetPreviewViewBox {
  assertViewBox(viewBox)
  assertViewport(viewport)
  if (
    !Number.isFinite(factor) ||
    factor <= 0 ||
    !Number.isFinite(minWidth) ||
    !Number.isFinite(maxWidth) ||
    minWidth <= 0 ||
    maxWidth < minWidth
  ) {
    throw new RangeError('Zoom factor and width limits must be finite and positive')
  }

  const anchor = netPreviewScreenToWorld(pointer, viewBox, viewport)
  if (!anchor) throw new RangeError('Zoom pointer must be inside the rendered SVG content')

  const width = Math.min(maxWidth, Math.max(minWidth, viewBox.width * factor))
  const height = width * (viewBox.height / viewBox.width)
  const content = getNetPreviewContentRect(viewBox, viewport)
  const relativeX = (pointer.x - content.left) / content.width
  const relativeY = (pointer.y - content.top) / content.height

  return {
    x: anchor.x - relativeX * width,
    y: anchor.y - (1 - relativeY) * height,
    width,
    height,
  }
}

/** Pan by screen pixels while preserving Cartesian orientation (+Y upward). */
export function panNetPreviewByPixels(
  viewBox: NetPreviewViewBox,
  viewport: NetPreviewViewport,
  deltaX: number,
  deltaY: number,
): NetPreviewViewBox {
  assertViewBox(viewBox)
  assertViewport(viewport)
  if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY)) {
    throw new RangeError('Pan deltas must be finite')
  }

  const content = getNetPreviewContentRect(viewBox, viewport)
  return {
    x: viewBox.x - (deltaX / content.width) * viewBox.width,
    y: viewBox.y + (deltaY / content.height) * viewBox.height,
    width: viewBox.width,
    height: viewBox.height,
  }
}
