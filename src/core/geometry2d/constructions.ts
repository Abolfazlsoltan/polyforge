import {
  DEFAULT_GEOMETRY_TOLERANCE,
  Geometry2DError,
  type Circle2,
  type Line2,
  type Point2,
  type Segment2,
  type Vector2,
  type Ray2,
} from './types'
import {
  createLine2,
  createPoint2,
  createRay2,
  normalizeVector2,
  vectorBetween,
} from './primitives'

export type LineIntersection2 =
  | { readonly kind: 'point'; readonly point: Point2 }
  | { readonly kind: 'parallel' }
  | { readonly kind: 'coincident' }

export type SegmentIntersection2 =
  | { readonly kind: 'none' }
  | { readonly kind: 'point'; readonly point: Point2 }
  | { readonly kind: 'overlap'; readonly start: Point2; readonly end: Point2 }

export type CircleIntersection2 =
  | { readonly kind: 'none' }
  | { readonly kind: 'tangent'; readonly point: Point2 }
  | { readonly kind: 'two-points'; readonly points: readonly [Point2, Point2] }
  | { readonly kind: 'coincident' }

function cross(first: Vector2, second: Vector2): number {
  return first[0] * second[1] - first[1] * second[0]
}

function dot(first: Vector2, second: Vector2): number {
  return first[0] * second[0] + first[1] * second[1]
}

function subtract(first: Point2, second: Point2): Vector2 {
  return [first[0] - second[0], first[1] - second[1]]
}

function addScaled(point: Point2, direction: Vector2, scale: number): Point2 {
  return [point[0] + direction[0] * scale, point[1] + direction[1] * scale]
}

function distance(first: Point2, second: Point2): number {
  return Math.hypot(first[0] - second[0], first[1] - second[1])
}

function validateTolerance(tolerance: number): void {
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new Geometry2DError('Tolerance must be a finite positive number')
  }
}

/** Construct the internal bisector of the smaller angle between two rays. */
export function angleBisectorRay2(
  vertex: Point2,
  firstRayPoint: Point2,
  secondRayPoint: Point2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Ray2 {
  validateTolerance(tolerance)
  const firstDirection = normalizeVector2(vectorBetween(vertex, firstRayPoint), tolerance)
  const secondDirection = normalizeVector2(vectorBetween(vertex, secondRayPoint), tolerance)
  const bisector: Vector2 = [
    firstDirection[0] + secondDirection[0],
    firstDirection[1] + secondDirection[1],
  ]
  if (Math.hypot(bisector[0], bisector[1]) <= tolerance) {
    throw new Geometry2DError('Opposite rays do not define a unique smaller-angle bisector')
  }
  return createRay2(vertex, bisector, tolerance)
}

export function midpoint(first: Point2, second: Point2): Point2 {
  return createPoint2((first[0] + second[0]) / 2, (first[1] + second[1]) / 2)
}

export function parallelLineThrough(line: Line2, point: Point2): Line2 {
  return createLine2(point, line.direction)
}

export function perpendicularLineThrough(line: Line2, point: Point2): Line2 {
  return createLine2(point, [-line.direction[1], line.direction[0]])
}

/** Intersect two infinite lines, distinguishing parallel from coincident lines. */
export function intersectLines2(
  first: Line2,
  second: Line2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): LineIntersection2 {
  validateTolerance(tolerance)
  const denominator = cross(first.direction, second.direction)
  const delta = vectorBetween(first.point, second.point)
  if (Math.abs(denominator) <= tolerance) {
    return Math.abs(cross(delta, first.direction)) <= tolerance
      ? { kind: 'coincident' }
      : { kind: 'parallel' }
  }
  const parameter = cross(delta, second.direction) / denominator
  return { kind: 'point', point: addScaled(first.point, first.direction, parameter) }
}

/** Intersect two finite segments, including collinear endpoint and overlap cases. */
export function intersectSegments2(
  first: Segment2,
  second: Segment2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): SegmentIntersection2 {
  validateTolerance(tolerance)
  const r = subtract(first.end, first.start)
  const s = subtract(second.end, second.start)
  const rLength = first.length
  const sLength = second.length
  const denominator = cross(r, s)
  const delta = subtract(second.start, first.start)
  const epsilon = tolerance * Math.max(1, rLength, sLength)

  if (Math.abs(denominator) <= epsilon) {
    if (Math.abs(cross(delta, r)) > epsilon) return { kind: 'none' }

    const axis: Vector2 = [r[0] / rLength, r[1] / rLength]
    const firstStart = 0
    const firstEnd = rLength
    const secondStart = dot(delta, axis)
    const secondEnd = secondStart + dot(s, axis)
    const low = Math.max(firstStart, Math.min(secondStart, secondEnd))
    const high = Math.min(firstEnd, Math.max(secondStart, secondEnd))
    if (high < low - tolerance) return { kind: 'none' }
    if (Math.abs(high - low) <= tolerance) {
      return { kind: 'point', point: addScaled(first.start, axis, (low + high) / 2) }
    }
    return {
      kind: 'overlap',
      start: addScaled(first.start, axis, low),
      end: addScaled(first.start, axis, high),
    }
  }

  const t = cross(delta, s) / denominator
  const u = cross(delta, r) / denominator
  const parameterToleranceFirst = tolerance / rLength
  const parameterToleranceSecond = tolerance / sLength
  if (
    t < -parameterToleranceFirst ||
    t > 1 + parameterToleranceFirst ||
    u < -parameterToleranceSecond ||
    u > 1 + parameterToleranceSecond
  ) {
    return { kind: 'none' }
  }

  return {
    kind: 'point',
    point: addScaled(first.start, r, Math.max(0, Math.min(1, t))),
  }
}

/** Intersect an infinite line and a circle. Returned points follow line direction. */
export function intersectLineCircle2(
  line: Line2,
  circle: Circle2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): CircleIntersection2 {
  validateTolerance(tolerance)
  const fromLine = subtract(circle.center, line.point)
  const along = dot(fromLine, line.direction)
  const closest = addScaled(line.point, line.direction, along)
  const offset = distance(closest, circle.center)
  if (offset > circle.radius + tolerance) return { kind: 'none' }

  if (Math.abs(circle.radius - offset) <= tolerance) {
    return { kind: 'tangent', point: closest }
  }

  const halfChordSquared = (circle.radius - offset) * (circle.radius + offset)
  const halfChord = Math.sqrt(Math.max(0, halfChordSquared))
  return {
    kind: 'two-points',
    points: [
      addScaled(closest, line.direction, -halfChord),
      addScaled(closest, line.direction, halfChord),
    ],
  }
}

/** Intersect two circles, reporting tangency and coincidence explicitly. */
export function intersectCircles2(
  first: Circle2,
  second: Circle2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): CircleIntersection2 {
  validateTolerance(tolerance)
  const between = subtract(second.center, first.center)
  const centerDistance = Math.hypot(between[0], between[1])
  if (centerDistance <= tolerance) {
    return Math.abs(first.radius - second.radius) <= tolerance
      ? { kind: 'coincident' }
      : { kind: 'none' }
  }
  if (
    centerDistance > first.radius + second.radius + tolerance ||
    centerDistance < Math.abs(first.radius - second.radius) - tolerance
  ) {
    return { kind: 'none' }
  }

  const along = (
    first.radius * first.radius -
    second.radius * second.radius +
    centerDistance * centerDistance
  ) / (2 * centerDistance)
  const heightSquared = first.radius * first.radius - along * along
  const unit: Vector2 = [between[0] / centerDistance, between[1] / centerDistance]
  const base = addScaled(first.center, unit, along)
  const height = Math.sqrt(Math.max(0, heightSquared))
  if (height <= tolerance) return { kind: 'tangent', point: base }
  const perpendicular: Vector2 = [-unit[1], unit[0]]
  return {
    kind: 'two-points',
    points: [
      addScaled(base, perpendicular, height),
      addScaled(base, perpendicular, -height),
    ],
  }
}
