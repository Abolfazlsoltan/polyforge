import {
  DEFAULT_GEOMETRY3D_TOLERANCE,
  Geometry3DError,
  type Line3,
  type Plane3,
  type Point3,
  type Ray3,
  type Segment3,
  type Vector3,
} from './types'
import {
  crossProduct3,
  dotProduct3,
  distanceBetweenPoints3,
  scaleVector3,
  subtractPoints3,
} from './vector'

export type LinePlaneIntersection3 =
  | { readonly kind: 'point'; readonly point: Point3; readonly parameter: number }
  | { readonly kind: 'parallel' }
  | { readonly kind: 'contained' }

export type PlaneRelation3 =
  | { readonly kind: 'coincident' }
  | { readonly kind: 'parallel' }
  | { readonly kind: 'intersection'; readonly line: Line3 }

export type LineRelation3 =
  | { readonly kind: 'coincident' }
  | { readonly kind: 'parallel' }
  | { readonly kind: 'intersection'; readonly point: Point3 }
  | { readonly kind: 'skew'; readonly closestPoints: readonly [Point3, Point3]; readonly distance: number }

function validateTolerance(tolerance: number): void {
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new Geometry3DError('Tolerance must be finite and positive')
  }
}

function addScaled(point: Point3, vector: Vector3, factor: number): Point3 {
  return [
    point[0] + vector[0] * factor,
    point[1] + vector[1] * factor,
    point[2] + vector[2] * factor,
  ]
}

/** Signed distance from a point to a plane with a unit normal. */
export function signedDistancePointToPlane3(point: Point3, plane: Plane3): number {
  return dotProduct3(subtractPoints3(point, plane.point), plane.normal)
}

export function distancePointToPlane3(point: Point3, plane: Plane3): number {
  return Math.abs(signedDistancePointToPlane3(point, plane))
}

export function intersectLinePlane3(
  line: Line3,
  plane: Plane3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): LinePlaneIntersection3 {
  validateTolerance(tolerance)
  const denominator = dotProduct3(plane.normal, line.direction)
  const numerator = dotProduct3(plane.normal, subtractPoints3(plane.point, line.point))
  if (Math.abs(denominator) <= tolerance) {
    return Math.abs(numerator) <= tolerance ? { kind: 'contained' } : { kind: 'parallel' }
  }
  const parameter = numerator / denominator
  return { kind: 'point', point: addScaled(line.point, line.direction, parameter), parameter }
}

export function intersectRayPlane3(
  ray: Ray3,
  plane: Plane3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): LinePlaneIntersection3 | { readonly kind: 'none' } {
  const result = intersectLinePlane3(
    { kind: 'line3', point: ray.origin, direction: ray.direction },
    plane,
    tolerance,
  )
  if (result.kind === 'point' && result.parameter < -tolerance) return { kind: 'none' }
  if (result.kind === 'point' && result.parameter < 0) {
    return { kind: 'point', point: ray.origin, parameter: 0 }
  }
  return result
}

export function intersectSegmentPlane3(
  segment: Segment3,
  plane: Plane3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): LinePlaneIntersection3 | { readonly kind: 'none' } {
  const direction = scaleVector3(subtractPoints3(segment.end, segment.start), 1 / segment.length)
  const result = intersectLinePlane3(
    { kind: 'line3', point: segment.start, direction },
    plane,
    tolerance,
  )
  if (result.kind === 'point' && (result.parameter < -tolerance || result.parameter > segment.length + tolerance)) {
    return { kind: 'none' }
  }
  if (result.kind === 'point' && result.parameter < 0) {
    return { kind: 'point', point: segment.start, parameter: 0 }
  }
  if (result.kind === 'point' && result.parameter > segment.length) {
    return { kind: 'point', point: segment.end, parameter: segment.length }
  }
  return result
}

/** Return the intersection line or distinguish parallel and coincident planes. */
export function relatePlanes3(
  first: Plane3,
  second: Plane3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): PlaneRelation3 {
  validateTolerance(tolerance)
  const direction = crossProduct3(first.normal, second.normal)
  const denominator = dotProduct3(direction, direction)
  const firstOffset = dotProduct3(first.normal, first.point)
  const secondOffset = dotProduct3(second.normal, second.point)

  if (denominator <= tolerance * tolerance) {
    return distancePointToPlane3(second.point, first) <= tolerance
      ? { kind: 'coincident' }
      : { kind: 'parallel' }
  }

  const firstCross = crossProduct3(second.normal, direction)
  const secondCross = crossProduct3(direction, first.normal)
  const weightedFirst = scaleVector3(firstCross, firstOffset)
  const weightedSecond = scaleVector3(secondCross, secondOffset)
  const point: Point3 = [
    (weightedFirst[0] + weightedSecond[0]) / denominator,
    (weightedFirst[1] + weightedSecond[1]) / denominator,
    (weightedFirst[2] + weightedSecond[2]) / denominator,
  ]

  return {
    kind: 'intersection',
    line: { kind: 'line3', point, direction: scaleVector3(direction, 1 / Math.sqrt(denominator)) },
  }
}

/** Classify two infinite lines, including skew lines and their closest points. */
export function relateLines3(
  first: Line3,
  second: Line3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): LineRelation3 {
  validateTolerance(tolerance)
  const offset = subtractPoints3(first.point, second.point)
  const directionCross = crossProduct3(first.direction, second.direction)
  const denominator = dotProduct3(directionCross, directionCross)

  if (denominator <= tolerance * tolerance) {
    return distanceBetweenPoints3(
      crossProduct3(offset, first.direction),
      [0, 0, 0],
    ) <= tolerance
      ? { kind: 'coincident' }
      : { kind: 'parallel' }
  }

  const b = dotProduct3(first.direction, second.direction)
  const d = dotProduct3(first.direction, offset)
  const e = dotProduct3(second.direction, offset)
  const parameterFirst = (b * e - d) / denominator
  const parameterSecond = (e - b * d) / denominator
  const closestFirst = addScaled(first.point, first.direction, parameterFirst)
  const closestSecond = addScaled(second.point, second.direction, parameterSecond)
  const separation = distanceBetweenPoints3(closestFirst, closestSecond)

  if (separation <= tolerance) {
    const point: Point3 = [
      (closestFirst[0] + closestSecond[0]) / 2,
      (closestFirst[1] + closestSecond[1]) / 2,
      (closestFirst[2] + closestSecond[2]) / 2,
    ]
    return { kind: 'intersection', point }
  }

  return {
    kind: 'skew',
    closestPoints: [closestFirst, closestSecond],
    distance: separation,
  }
}
