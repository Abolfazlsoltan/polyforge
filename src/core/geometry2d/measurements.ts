import {
  DEFAULT_GEOMETRY_TOLERANCE,
  Geometry2DError,
  MAX_POLYGON_VERTICES,
  type Circle2,
  type Point2,
  type Polygonal2,
} from './types'

export interface CircleMeasurements2 {
  readonly radius: number
  readonly diameter: number
  readonly circumference: number
  readonly area: number
}

export interface PolygonMeasurements2 {
  readonly vertexCount: number
  readonly perimeter: number
  readonly signedArea: number
  readonly area: number
  readonly centroid: Point2
  readonly interiorAnglesRadians: readonly number[]
  readonly interiorAnglesDegrees: readonly number[]
}

export type TriangleSideClassification = 'equilateral' | 'isosceles' | 'scalene'
export type TriangleAngleClassification = 'acute' | 'right' | 'obtuse'

export interface TriangleMeasurements2 {
  readonly sideLengths: readonly [number, number, number]
  readonly anglesRadians: readonly [number, number, number]
  readonly anglesDegrees: readonly [number, number, number]
  readonly perimeter: number
  readonly area: number
  readonly sideClassification: TriangleSideClassification
  readonly angleClassification: TriangleAngleClassification
}

export interface RegularPolygonMeasurements2 {
  readonly vertexCount: number
  readonly sideLength: number
  readonly perimeter: number
  readonly area: number
  readonly interiorAngleRadians: number
  readonly interiorAngleDegrees: number
  readonly exteriorAngleRadians: number
  readonly exteriorAngleDegrees: number
  readonly circumradius: number
  readonly inradius: number
}

export interface AngleMeasurement2 {
  /** Smaller unsigned angle in radians, in the range [0, π]. */
  readonly radians: number
  readonly degrees: number
}

function assertDirection(vector: Point2, label: string, tolerance: number): void {
  if (
    !Number.isFinite(vector[0]) ||
    !Number.isFinite(vector[1]) ||
    Math.hypot(vector[0], vector[1]) <= tolerance
  ) {
    throw new Geometry2DError(label + ' must be a finite non-zero vector')
  }
}

function distance(first: Point2, second: Point2): number {
  return Math.hypot(first[0] - second[0], first[1] - second[1])
}

function cross(first: Point2, second: Point2): number {
  return first[0] * second[1] - first[1] * second[0]
}

function subtract(first: Point2, second: Point2): Point2 {
  return [first[0] - second[0], first[1] - second[1]]
}

/** Measure the smaller unsigned angle between two directed vectors. */
export function measureAngleBetweenVectors2(
  first: Point2,
  second: Point2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): AngleMeasurement2 {
  validateTolerance(tolerance)
  assertDirection(first, 'First direction', tolerance)
  assertDirection(second, 'Second direction', tolerance)
  const radians = Math.atan2(
    Math.abs(cross(first, second)),
    first[0] * second[0] + first[1] * second[1],
  )
  return { radians, degrees: (radians * 180) / Math.PI }
}

/** Measure the smaller angle ABC in radians and degrees, with B as the vertex. */
export function measureAngleAtPoint2(
  firstPoint: Point2,
  vertex: Point2,
  secondPoint: Point2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): AngleMeasurement2 {
  return measureAngleBetweenVectors2(
    subtract(firstPoint, vertex),
    subtract(secondPoint, vertex),
    tolerance,
  )
}

function validateTolerance(tolerance: number): void {
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new Geometry2DError('Tolerance must be a finite positive number')
  }
}

function polygonVertices(polygon: Polygonal2): readonly Point2[] {
  return polygon.vertices
}

/** Circle measurements are exact for the stored radius; no display rounding is applied. */
export function measureCircle2(circle: Circle2): CircleMeasurements2 {
  if (!Number.isFinite(circle.radius) || circle.radius <= 0) {
    throw new Geometry2DError('Circle radius must be a finite positive number')
  }
  return {
    radius: circle.radius,
    diameter: 2 * circle.radius,
    circumference: 2 * Math.PI * circle.radius,
    area: Math.PI * circle.radius * circle.radius,
  }
}

/** Signed area and centroid use the ordered polygon vertices (shoelace formula). */
export function measurePolygon2(
  polygon: Polygonal2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): PolygonMeasurements2 {
  validateTolerance(tolerance)
  const vertices = polygonVertices(polygon)
  if (vertices.length < 3) throw new Geometry2DError('A polygon needs at least three vertices')

  const origin = vertices[0]
  let twiceArea = 0
  let perimeter = 0
  let centroidXTimesSixArea = 0
  let centroidYTimesSixArea = 0
  for (let index = 0; index < vertices.length; index += 1) {
    const current = vertices[index]
    const next = vertices[(index + 1) % vertices.length]
    const localCurrent: Point2 = [current[0] - origin[0], current[1] - origin[1]]
    const localNext: Point2 = [next[0] - origin[0], next[1] - origin[1]]
    const determinant = cross(localCurrent, localNext)
    twiceArea += determinant
    centroidXTimesSixArea += (localCurrent[0] + localNext[0]) * determinant
    centroidYTimesSixArea += (localCurrent[1] + localNext[1]) * determinant
    perimeter += distance(current, next)
  }

  const signedArea = twiceArea / 2
  const xs = vertices.map((point) => point[0])
  const ys = vertices.map((point) => point[1])
  const scale = Math.max(
    tolerance,
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys),
  )
  if (Math.abs(signedArea) <= tolerance * scale) {
    throw new Geometry2DError('Polygon area is too small to measure')
  }
  const centroidDenominator = 6 * signedArea
  const interiorAnglesRadians = vertices.map((current, index) => {
    const previous = vertices[(index - 1 + vertices.length) % vertices.length]
    const next = vertices[(index + 1) % vertices.length]
    const incoming = subtract(current, previous)
    const outgoing = subtract(next, current)
    const turn = cross(incoming, outgoing) * Math.sign(signedArea)
    const dot = incoming[0] * outgoing[0] + incoming[1] * outgoing[1]
    return Math.PI - Math.atan2(turn, dot)
  })

  return {
    vertexCount: vertices.length,
    perimeter,
    signedArea,
    area: Math.abs(signedArea),
    centroid: [
      origin[0] + centroidXTimesSixArea / centroidDenominator,
      origin[1] + centroidYTimesSixArea / centroidDenominator,
    ],
    interiorAnglesRadians,
    interiorAnglesDegrees: interiorAnglesRadians.map((angle) => (angle * 180) / Math.PI),
  }
}

/** Calculate a triangle's side lengths, angles, area, and standard classifications. */
export function measureTriangle2(
  triangle: Extract<Polygonal2, { kind: 'triangle' }>,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): TriangleMeasurements2 {
  validateTolerance(tolerance)
  const [a, b, c] = triangle.vertices
  const sideA = distance(b, c)
  const sideB = distance(a, c)
  const sideC = distance(a, b)
  const sides: [number, number, number] = [sideA, sideB, sideC]
  const scale = Math.max(...sides)
  if (scale <= tolerance) throw new Geometry2DError('Triangle sides are degenerate')

  const angleAtA = Math.acos(clampCosine((sideB ** 2 + sideC ** 2 - sideA ** 2) / (2 * sideB * sideC)))
  const angleAtB = Math.acos(clampCosine((sideA ** 2 + sideC ** 2 - sideB ** 2) / (2 * sideA * sideC)))
  const angleAtC = Math.PI - angleAtA - angleAtB
  const angles: [number, number, number] = [angleAtA, angleAtB, angleAtC]
  const sorted = [...sides].sort((first, second) => first - second)
  const comparisonTolerance = tolerance * Math.max(1, scale)
  const equalAB = Math.abs(sideA - sideB) <= comparisonTolerance
  const equalBC = Math.abs(sideB - sideC) <= comparisonTolerance
  const equalAC = Math.abs(sideA - sideC) <= comparisonTolerance
  const sideClassification: TriangleSideClassification =
    equalAB && equalBC ? 'equilateral' : equalAB || equalBC || equalAC ? 'isosceles' : 'scalene'

  const squareDifference = sorted[0] ** 2 + sorted[1] ** 2 - sorted[2] ** 2
  const angleTolerance = tolerance * Math.max(scale, tolerance)
  const angleClassification: TriangleAngleClassification =
    Math.abs(squareDifference) <= angleTolerance
      ? 'right'
      : squareDifference > 0
        ? 'acute'
        : 'obtuse'

  const polygonMeasurements = measurePolygon2(triangle, tolerance)
  return {
    sideLengths: sides,
    anglesRadians: angles,
    anglesDegrees: angles.map((angle) => (angle * 180) / Math.PI) as [number, number, number],
    perimeter: sides[0] + sides[1] + sides[2],
    area: polygonMeasurements.area,
    sideClassification,
    angleClassification,
  }
}

function clampCosine(value: number): number {
  return Math.max(-1, Math.min(1, value))
}

/** Calculate exact regular-polygon properties from side count and circumradius. */
export function measureRegularPolygon2(
  vertexCount: number,
  circumradius: number,
): RegularPolygonMeasurements2 {
  if (!Number.isInteger(vertexCount) || vertexCount < 3 || vertexCount > MAX_POLYGON_VERTICES) {
    throw new Geometry2DError('A regular polygon needs an integer vertex count from 3 to ' + MAX_POLYGON_VERTICES)
  }
  if (!Number.isFinite(circumradius) || circumradius <= 0) {
    throw new Geometry2DError('Circumradius must be finite and positive')
  }

  const centralAngle = (2 * Math.PI) / vertexCount
  const interiorAngle = Math.PI - centralAngle
  const sideLength = 2 * circumradius * Math.sin(Math.PI / vertexCount)
  const perimeter = vertexCount * sideLength
  const inradius = circumradius * Math.cos(Math.PI / vertexCount)
  const area = (vertexCount * circumradius * circumradius * Math.sin(centralAngle)) / 2

  return {
    vertexCount,
    sideLength,
    perimeter,
    area,
    interiorAngleRadians: interiorAngle,
    interiorAngleDegrees: (interiorAngle * 180) / Math.PI,
    exteriorAngleRadians: centralAngle,
    exteriorAngleDegrees: (centralAngle * 180) / Math.PI,
    circumradius,
    inradius,
  }
}
