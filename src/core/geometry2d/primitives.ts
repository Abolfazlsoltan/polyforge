import {
  DEFAULT_GEOMETRY_TOLERANCE,
  Geometry2DError,
  MAX_POLYGON_VERTICES,
  type Circle2,
  type Line2,
  type Point2,
  type Polygon2,
  type Ray2,
  type Segment2,
  type Triangle2,
  type Vector2,
} from './types'

function assertTolerance(tolerance: number): void {
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new Geometry2DError('Tolerance must be a finite positive number')
  }
}

function assertPoint(point: Point2, label: string): void {
  if (
    !Array.isArray(point) ||
    point.length !== 2 ||
    !Number.isFinite(point[0]) ||
    !Number.isFinite(point[1])
  ) {
    throw new Geometry2DError(label + ' must contain two finite coordinates')
  }
}

function cross(a: Vector2, b: Vector2): number {
  return a[0] * b[1] - a[1] * b[0]
}

function subtract(a: Point2, b: Point2): Vector2 {
  return [a[0] - b[0], a[1] - b[1]]
}

function distance(a: Point2, b: Point2): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}

function orientation(a: Point2, b: Point2, c: Point2): number {
  return cross(subtract(b, a), subtract(c, a))
}

function onSegment(point: Point2, start: Point2, end: Point2, tolerance: number): boolean {
  const scale = Math.max(tolerance, distance(start, end))
  if (Math.abs(orientation(start, end, point)) > tolerance * scale) return false
  return (
    point[0] >= Math.min(start[0], end[0]) - tolerance &&
    point[0] <= Math.max(start[0], end[0]) + tolerance &&
    point[1] >= Math.min(start[1], end[1]) - tolerance &&
    point[1] <= Math.max(start[1], end[1]) + tolerance
  )
}

function segmentsIntersect(
  a: Point2,
  b: Point2,
  c: Point2,
  d: Point2,
  tolerance: number,
): boolean {
  const scale = Math.max(tolerance, distance(a, b), distance(c, d))
  const epsilon = tolerance * scale
  const o1 = orientation(a, b, c)
  const o2 = orientation(a, b, d)
  const o3 = orientation(c, d, a)
  const o4 = orientation(c, d, b)

  if (
    ((o1 > epsilon && o2 < -epsilon) || (o1 < -epsilon && o2 > epsilon)) &&
    ((o3 > epsilon && o4 < -epsilon) || (o3 < -epsilon && o4 > epsilon))
  ) {
    return true
  }

  return (
    (Math.abs(o1) <= epsilon && onSegment(c, a, b, tolerance)) ||
    (Math.abs(o2) <= epsilon && onSegment(d, a, b, tolerance)) ||
    (Math.abs(o3) <= epsilon && onSegment(a, c, d, tolerance)) ||
    (Math.abs(o4) <= epsilon && onSegment(b, c, d, tolerance))
  )
}

/** Validate and copy a point. */
export function createPoint2(x: number, y: number): Point2 {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    throw new Geometry2DError('Point coordinates must be finite')
  }
  return [x, y]
}

/** Return the vector from `from` to `to`. */
export function vectorBetween(from: Point2, to: Point2): Vector2 {
  assertPoint(from, 'Start point')
  assertPoint(to, 'End point')
  return [to[0] - from[0], to[1] - from[1]]
}

export function vectorLength(vector: Vector2): number {
  assertPoint(vector, 'Vector')
  return Math.hypot(vector[0], vector[1])
}

export function normalizeVector2(
  vector: Vector2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Vector2 {
  assertTolerance(tolerance)
  assertPoint(vector, 'Vector')
  const magnitude = vectorLength(vector)
  if (magnitude <= tolerance) {
    throw new Geometry2DError('A zero-length vector cannot be normalized')
  }
  return [vector[0] / magnitude, vector[1] / magnitude]
}

export function distanceBetweenPoints(first: Point2, second: Point2): number {
  assertPoint(first, 'First point')
  assertPoint(second, 'Second point')
  return distance(first, second)
}

export function createLine2(
  point: Point2,
  direction: Vector2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Line2 {
  assertPoint(point, 'Line point')
  return { kind: 'line', point: [point[0], point[1]], direction: normalizeVector2(direction, tolerance) }
}

export function lineThroughPoints(
  first: Point2,
  second: Point2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Line2 {
  return createLine2(first, vectorBetween(first, second), tolerance)
}

export function createRay2(
  origin: Point2,
  direction: Vector2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Ray2 {
  assertPoint(origin, 'Ray origin')
  return { kind: 'ray', origin: [origin[0], origin[1]], direction: normalizeVector2(direction, tolerance) }
}

export function createSegment2(
  start: Point2,
  end: Point2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Segment2 {
  assertPoint(start, 'Segment start')
  assertPoint(end, 'Segment end')
  const length = distance(start, end)
  if (length <= tolerance) {
    throw new Geometry2DError('A segment must have positive length')
  }
  return {
    kind: 'segment',
    start: [start[0], start[1]],
    end: [end[0], end[1]],
    length,
  }
}

export function createCircle2(
  center: Point2,
  radius: number,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Circle2 {
  assertPoint(center, 'Circle center')
  assertTolerance(tolerance)
  if (!Number.isFinite(radius) || radius <= tolerance) {
    throw new Geometry2DError('Circle radius must be finite and greater than tolerance')
  }
  return { kind: 'circle', center: [center[0], center[1]], radius }
}

function signedArea(vertices: readonly Point2[]): number {
  const origin = vertices[0]
  let twiceArea = 0
  for (let index = 0; index < vertices.length; index += 1) {
    const current = vertices[index]
    const next = vertices[(index + 1) % vertices.length]
    const currentX = current[0] - origin[0]
    const currentY = current[1] - origin[1]
    const nextX = next[0] - origin[0]
    const nextY = next[1] - origin[1]
    twiceArea += currentX * nextY - nextX * currentY
  }
  return twiceArea / 2
}

function validatePolygonVertices(
  input: readonly Point2[],
  tolerance: number,
): Point2[] {
  assertTolerance(tolerance)
  if (input.length < 3) {
    throw new Geometry2DError('A polygon needs at least three vertices')
  }
  if (input.length > MAX_POLYGON_VERTICES) {
    throw new Geometry2DError('A polygon cannot exceed ' + MAX_POLYGON_VERTICES + ' vertices')
  }

  const vertices = input.map((point, index) => {
    assertPoint(point, 'Polygon vertex ' + index)
    return [point[0], point[1]] as Point2
  })

  for (let first = 0; first < vertices.length; first += 1) {
    for (let second = first + 1; second < vertices.length; second += 1) {
      if (distance(vertices[first], vertices[second]) <= tolerance) {
        throw new Geometry2DError('A polygon cannot repeat or collapse vertices')
      }
    }
  }

  for (let first = 0; first < vertices.length; first += 1) {
    const firstEnd = (first + 1) % vertices.length
    for (let second = first + 1; second < vertices.length; second += 1) {
      const secondEnd = (second + 1) % vertices.length
      const adjacent =
        first === second ||
        firstEnd === second ||
        secondEnd === first
      if (adjacent) continue
      if (
        segmentsIntersect(
          vertices[first],
          vertices[firstEnd],
          vertices[second],
          vertices[secondEnd],
          tolerance,
        )
      ) {
        throw new Geometry2DError('A polygon must be simple and cannot self-intersect')
      }
    }
  }

  const area = signedArea(vertices)
  const xs = vertices.map((point) => point[0])
  const ys = vertices.map((point) => point[1])
  const coordinateScale = Math.max(
    tolerance,
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys),
  )
  if (Math.abs(area) <= tolerance * coordinateScale) {
    throw new Geometry2DError('A polygon must enclose a non-zero area')
  }
  return vertices
}

/** Create a simple, non-degenerate polygon without changing its vertex order. */
export function createPolygon2(
  vertices: readonly Point2[],
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Polygon2 {
  return { kind: 'polygon', vertices: validatePolygonVertices(vertices, tolerance) }
}

/** Create a validated triangle. Its vertex order controls its signed winding. */
export function createTriangle2(
  a: Point2,
  b: Point2,
  c: Point2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Triangle2 {
  const vertices = validatePolygonVertices([a, b, c], tolerance)
  return {
    kind: 'triangle',
    vertices: [vertices[0], vertices[1], vertices[2]],
  }
}

/**
 * Construct a regular polygon from its circumcenter and circumradius.
 * The first vertex is placed at `rotationRadians` from the positive X axis.
 */
export function createRegularPolygon2(
  center: Point2,
  circumradius: number,
  vertexCount: number,
  rotationRadians = 0,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Polygon2 {
  assertPoint(center, 'Polygon center')
  assertTolerance(tolerance)
  if (!Number.isFinite(circumradius) || circumradius <= tolerance) {
    throw new Geometry2DError('Circumradius must be finite and greater than tolerance')
  }
  if (!Number.isInteger(vertexCount) || vertexCount < 3 || vertexCount > MAX_POLYGON_VERTICES) {
    throw new Geometry2DError('A regular polygon needs an integer vertex count from 3 to ' + MAX_POLYGON_VERTICES)
  }
  if (!Number.isFinite(rotationRadians)) {
    throw new Geometry2DError('Polygon rotation must be finite')
  }

  const vertices = Array.from({ length: vertexCount }, (_, index) => {
    const angle = rotationRadians + (2 * Math.PI * index) / vertexCount
    return [
      center[0] + circumradius * Math.cos(angle),
      center[1] + circumradius * Math.sin(angle),
    ] as Point2
  })
  return createPolygon2(vertices, tolerance)
}
