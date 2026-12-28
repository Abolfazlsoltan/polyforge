import type { Point2 } from '../../core/geometry2d/types.ts'

export interface ViewBox2D {
  /** Minimum X in world coordinates. */
  readonly x: number
  /** Minimum Y in world coordinates. */
  readonly y: number
  readonly width: number
  readonly height: number
}

export interface ScreenPoint2D {
  readonly x: number
  readonly y: number
}

function assertView(view: ViewBox2D): void {
  if (
    !Number.isFinite(view.x) ||
    !Number.isFinite(view.y) ||
    !Number.isFinite(view.width) ||
    !Number.isFinite(view.height) ||
    view.width <= 0 ||
    view.height <= 0
  ) {
    throw new RangeError('View dimensions and origin must be finite and positive')
  }
}

/** Expand the shorter world dimension to match the actual viewport aspect ratio. */
export function matchViewAspect2D(
  view: ViewBox2D,
  viewportWidth: number,
  viewportHeight: number,
): ViewBox2D {
  assertView(view)
  if (
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    throw new RangeError('Viewport dimensions must be finite and positive')
  }

  const aspect = viewportWidth / viewportHeight
  const viewAspect = view.width / view.height
  const centerX = view.x + view.width / 2
  const centerY = view.y + view.height / 2
  const width = viewAspect > aspect ? view.width : view.height * aspect
  const height = viewAspect > aspect ? view.width / aspect : view.height
  return { x: centerX - width / 2, y: centerY - height / 2, width, height }
}

export function screenToWorld2D(
  screen: ScreenPoint2D,
  view: ViewBox2D,
  viewportWidth: number,
  viewportHeight: number,
): Point2 {
  assertView(view)
  if (
    !Number.isFinite(screen.x) ||
    !Number.isFinite(screen.y) ||
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    throw new RangeError('Screen coordinates and viewport dimensions must be finite and positive')
  }

  return [
    view.x + (screen.x / viewportWidth) * view.width,
    view.y + (1 - screen.y / viewportHeight) * view.height,
  ]
}

/** Zoom around a world-space anchor; the anchor stays at the same canvas location. */
export function zoomViewAt2D(
  view: ViewBox2D,
  anchor: Point2,
  factor: number,
  minWidth = 0.0001,
  maxWidth = 1_000_000,
): ViewBox2D {
  assertView(view)
  if (
    !Number.isFinite(anchor[0]) ||
    !Number.isFinite(anchor[1]) ||
    !Number.isFinite(factor) ||
    factor <= 0 ||
    !Number.isFinite(minWidth) ||
    !Number.isFinite(maxWidth) ||
    minWidth <= 0 ||
    maxWidth < minWidth
  ) {
    throw new RangeError('Zoom anchor, factor, and bounds are invalid')
  }

  const width = Math.min(maxWidth, Math.max(minWidth, view.width * factor))
  const height = view.height * (width / view.width)
  const relativeX = (anchor[0] - view.x) / view.width
  const relativeY = (anchor[1] - view.y) / view.height

  return {
    x: anchor[0] - relativeX * width,
    y: anchor[1] - relativeY * height,
    width,
    height,
  }
}

/** Move the drawing with the pointer: positive screen X moves view origin left. */
export function panViewByPixels2D(
  view: ViewBox2D,
  deltaX: number,
  deltaY: number,
  viewportWidth: number,
  viewportHeight: number,
): ViewBox2D {
  assertView(view)
  if (
    !Number.isFinite(deltaX) ||
    !Number.isFinite(deltaY) ||
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    throw new RangeError('Pan deltas and viewport dimensions must be finite')
  }

  return {
    x: view.x - (deltaX / viewportWidth) * view.width,
    y: view.y + (deltaY / viewportHeight) * view.height,
    width: view.width,
    height: view.height,
  }
}

/**
 * Apply pinch zoom around the world point that was beneath the first gesture midpoint,
 * then follow the moving midpoint with two-finger pan.
 */
export function pinchView2D(
  startView: ViewBox2D,
  startAnchor: Point2,
  startDistance: number,
  currentDistance: number,
  currentMidpoint: ScreenPoint2D,
  viewportWidth: number,
  viewportHeight: number,
): ViewBox2D {
  assertView(startView)
  if (
    !Number.isFinite(startDistance) ||
    !Number.isFinite(currentDistance) ||
    !Number.isFinite(startAnchor[0]) ||
    !Number.isFinite(startAnchor[1]) ||
    !Number.isFinite(currentMidpoint.x) ||
    !Number.isFinite(currentMidpoint.y) ||
    !Number.isFinite(viewportWidth) ||
    !Number.isFinite(viewportHeight) ||
    startDistance <= 0 ||
    currentDistance <= 0 ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  ) {
    throw new RangeError('Pinch distances must be finite and positive')
  }

  const factor = startDistance / currentDistance
  const width = Math.min(1_000_000, Math.max(0.0001, startView.width * factor))
  const height = startView.height * (width / startView.width)
  const relativeX = currentMidpoint.x / viewportWidth
  const relativeY = currentMidpoint.y / viewportHeight

  return {
    x: startAnchor[0] - relativeX * width,
    y: startAnchor[1] - (1 - relativeY) * height,
    width,
    height,
  }
}

export function snapPointToGrid2D(point: Point2, spacing = 1): Point2 {
  if (
    !Number.isFinite(point[0]) ||
    !Number.isFinite(point[1]) ||
    !Number.isFinite(spacing) ||
    spacing <= 0
  ) {
    throw new RangeError('Snap point and grid spacing must be finite; spacing must be positive')
  }

  return [
    Math.round(point[0] / spacing) * spacing,
    Math.round(point[1] / spacing) * spacing,
  ]
}

/** Fit all supplied world points into a square view with a proportional margin. */
export function fitViewToPoints2D(
  points: readonly Point2[],
  padding = 1.25,
  minimumSize = 10,
): ViewBox2D {
  if (
    !Number.isFinite(padding) ||
    padding < 1 ||
    !Number.isFinite(minimumSize) ||
    minimumSize <= 0
  ) {
    throw new RangeError('Fit padding must be at least one and minimum size must be positive')
  }

  if (points.length === 0) {
    return { x: -minimumSize / 2, y: -minimumSize / 2, width: minimumSize, height: minimumSize }
  }

  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY
  for (const point of points) {
    if (!Number.isFinite(point[0]) || !Number.isFinite(point[1])) {
      throw new RangeError('Fit points must contain finite coordinates')
    }
    minX = Math.min(minX, point[0])
    minY = Math.min(minY, point[1])
    maxX = Math.max(maxX, point[0])
    maxY = Math.max(maxY, point[1])
  }

  const size = Math.max(maxX - minX, maxY - minY, minimumSize / padding) * padding
  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  return { x: centerX - size / 2, y: centerY - size / 2, width: size, height: size }
}
