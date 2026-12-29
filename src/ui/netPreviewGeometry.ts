import type { GlueTab } from '../core/nets/glueTabs'
import type { UnfoldedPolyhedron } from '../core/nets/unfoldPolyhedron'

export interface NetViewBox {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export interface NetViewPoint {
  readonly x: number
  readonly y: number
}

function assertViewBox(viewBox: NetViewBox): void {
  if (
    !Number.isFinite(viewBox.x) ||
    !Number.isFinite(viewBox.y) ||
    !Number.isFinite(viewBox.width) ||
    !Number.isFinite(viewBox.height) ||
    viewBox.width <= 0 ||
    viewBox.height <= 0
  ) {
    throw new Error('Net view box must contain finite coordinates and positive dimensions')
  }
}

/** Calculate a padded, finite SVG view box from canonical net faces and optional tabs. */
export function calculateNetViewBox(
  net: UnfoldedPolyhedron,
  tabs: readonly GlueTab[] = [],
  paddingRatio = 0.14,
): NetViewBox {
  if (!Number.isFinite(paddingRatio) || paddingRatio < 0 || paddingRatio > 2) {
    throw new Error('Net preview padding ratio must be between 0 and 2')
  }

  const points: { x: number; y: number }[] = []
  for (const face of net.faces) {
    for (const vertex of face.vertices) {
      const [x, y] = vertex.position
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        throw new Error('Net preview cannot display non-finite face coordinates')
      }
      points.push({ x, y })
    }
  }
  for (const tab of tabs) {
    for (const [x, y] of tab.outline) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        throw new Error('Net preview cannot display non-finite glue-tab coordinates')
      }
      points.push({ x, y })
    }
  }

  if (points.length < 3) throw new Error('Net preview requires at least one polygon')

  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY
  for (const point of points) {
    minX = Math.min(minX, point.x)
    minY = Math.min(minY, point.y)
    maxX = Math.max(maxX, point.x)
    maxY = Math.max(maxY, point.y)
  }

  const width = maxX - minX
  const height = maxY - minY
  if (width <= 0 || height <= 0) {
    throw new Error('Net preview bounds must have positive width and height')
  }

  return {
    x: minX - width * paddingRatio,
    y: minY - height * paddingRatio,
    width: width * (1 + paddingRatio * 2),
    height: height * (1 + paddingRatio * 2),
  }
}

/** Zoom around a point in SVG/model coordinates without moving that anchor on screen. */
export function zoomNetViewBox(
  viewBox: NetViewBox,
  anchor: NetViewPoint,
  factor: number,
): NetViewBox {
  assertViewBox(viewBox)
  if (
    !Number.isFinite(anchor.x) ||
    !Number.isFinite(anchor.y) ||
    !Number.isFinite(factor) ||
    factor <= 0
  ) {
    throw new Error('Net preview zoom requires a finite anchor and positive scale factor')
  }

  const width = viewBox.width * factor
  const height = viewBox.height * factor
  return {
    x: anchor.x - (anchor.x - viewBox.x) * factor,
    y: anchor.y - (anchor.y - viewBox.y) * factor,
    width,
    height,
  }
}

/** Translate the view box by a pointer drag measured in viewport pixels. */
export function panNetViewBox(
  viewBox: NetViewBox,
  deltaXpx: number,
  deltaYpx: number,
  viewportWidth: number,
  viewportHeight: number,
): NetViewBox {
  assertViewBox(viewBox)
  if (
    !Number.isFinite(deltaXpx) ||
    !Number.isFinite(deltaYpx) ||
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    throw new Error('Net preview pan requires finite pointer deltas and positive viewport dimensions')
  }

  return {
    ...viewBox,
    x: viewBox.x - (deltaXpx * viewBox.width) / viewportWidth,
    y: viewBox.y - (deltaYpx * viewBox.height) / viewportHeight,
  }
}


/**
 * Convert a client pointer position to SVG/model coordinates using the
 * default preserveAspectRatio="xMidYMid meet" letterboxing behavior.
 */
export function clientPointToNetPoint(
  clientX: number,
  clientY: number,
  viewport: { readonly left: number; readonly top: number; readonly width: number; readonly height: number },
  viewBox: NetViewBox,
): NetViewPoint {
  assertViewBox(viewBox)
  if (
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY) ||
    !Number.isFinite(viewport.left) ||
    !Number.isFinite(viewport.top) ||
    !Number.isFinite(viewport.width) ||
    !Number.isFinite(viewport.height) ||
    viewport.width <= 0 ||
    viewport.height <= 0
  ) {
    throw new Error('Net preview pointer conversion requires finite coordinates and positive viewport dimensions')
  }

  const scale = Math.min(viewport.width / viewBox.width, viewport.height / viewBox.height)
  const renderedWidth = viewBox.width * scale
  const renderedHeight = viewBox.height * scale
  const offsetX = (viewport.width - renderedWidth) / 2
  const offsetY = (viewport.height - renderedHeight) / 2

  return {
    x: viewBox.x + (clientX - viewport.left - offsetX) / scale,
    y: viewBox.y + (clientY - viewport.top - offsetY) / scale,
  }
}
