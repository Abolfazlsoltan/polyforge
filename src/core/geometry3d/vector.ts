import {
  DEFAULT_GEOMETRY3D_TOLERANCE,
  Geometry3DError,
  type Point3,
  type Vector3,
} from './types'

export function assertFinitePoint3(point: Point3, label = 'Point'): void {
  if (
    !Array.isArray(point) ||
    point.length !== 3 ||
    !Number.isFinite(point[0]) ||
    !Number.isFinite(point[1]) ||
    !Number.isFinite(point[2])
  ) {
    throw new Geometry3DError(label + ' must contain three finite coordinates')
  }
}

export function addVector3(point: Point3, vector: Vector3): Point3 {
  assertFinitePoint3(point)
  assertFinitePoint3(vector, 'Vector')
  return [point[0] + vector[0], point[1] + vector[1], point[2] + vector[2]]
}

export function subtractPoints3(first: Point3, second: Point3): Vector3 {
  assertFinitePoint3(first, 'First point')
  assertFinitePoint3(second, 'Second point')
  return [first[0] - second[0], first[1] - second[1], first[2] - second[2]]
}

export function scaleVector3(vector: Vector3, factor: number): Vector3 {
  assertFinitePoint3(vector, 'Vector')
  if (!Number.isFinite(factor)) throw new Geometry3DError('Vector scale must be finite')
  return [vector[0] * factor, vector[1] * factor, vector[2] * factor]
}

export function dotProduct3(first: Vector3, second: Vector3): number {
  assertFinitePoint3(first, 'First vector')
  assertFinitePoint3(second, 'Second vector')
  return first[0] * second[0] + first[1] * second[1] + first[2] * second[2]
}

export function crossProduct3(first: Vector3, second: Vector3): Vector3 {
  assertFinitePoint3(first, 'First vector')
  assertFinitePoint3(second, 'Second vector')
  return [
    first[1] * second[2] - first[2] * second[1],
    first[2] * second[0] - first[0] * second[2],
    first[0] * second[1] - first[1] * second[0],
  ]
}

export function vectorLength3(vector: Vector3): number {
  assertFinitePoint3(vector, 'Vector')
  return Math.hypot(vector[0], vector[1], vector[2])
}

export function distanceBetweenPoints3(first: Point3, second: Point3): number {
  return vectorLength3(subtractPoints3(first, second))
}

export function normalizeVector3(
  vector: Vector3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): Vector3 {
  assertFinitePoint3(vector, 'Vector')
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new Geometry3DError('Tolerance must be finite and positive')
  }
  const length = vectorLength3(vector)
  if (length <= tolerance) throw new Geometry3DError('A zero-length vector cannot be normalized')
  return [vector[0] / length, vector[1] / length, vector[2] / length]
}

export function midpoint3(first: Point3, second: Point3): Point3 {
  assertFinitePoint3(first, 'First point')
  assertFinitePoint3(second, 'Second point')
  return [
    (first[0] + second[0]) / 2,
    (first[1] + second[1]) / 2,
    (first[2] + second[2]) / 2,
  ]
}

export function interpolatePoint3(first: Point3, second: Point3, t: number): Point3 {
  assertFinitePoint3(first, 'First point')
  assertFinitePoint3(second, 'Second point')
  if (!Number.isFinite(t)) throw new Geometry3DError('Interpolation parameter must be finite')
  return [
    first[0] + (second[0] - first[0]) * t,
    first[1] + (second[1] - first[1]) * t,
    first[2] + (second[2] - first[2]) * t,
  ]
}

export function projectVector3(vector: Vector3, onto: Vector3): Vector3 {
  assertFinitePoint3(vector, 'Vector')
  const direction = normalizeVector3(onto)
  const amount = dotProduct3(vector, direction)
  return scaleVector3(direction, amount)
}

export interface Angle3 {
  readonly radians: number
  readonly degrees: number
}

/** Return the smaller unsigned angle between two non-zero vectors. */
export function angleBetweenVectors3(
  first: Vector3,
  second: Vector3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): Angle3 {
  const a = normalizeVector3(first, tolerance)
  const b = normalizeVector3(second, tolerance)
  const radians = Math.atan2(
    vectorLength3(crossProduct3(a, b)),
    dotProduct3(a, b),
  )
  return { radians, degrees: (radians * 180) / Math.PI }
}
