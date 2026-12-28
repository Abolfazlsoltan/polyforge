import {
  DEFAULT_GEOMETRY_TOLERANCE,
  Geometry2DError,
  MAX_POLYGON_VERTICES,
  type Angle2,
  type Arc2,
  type Circle2,
  type Line2,
  type Point2,
  type Ray2,
  type Sector2,
  type StarPolygon2,
  type Vector2,
} from './types'
import {
  createLine2,
  createPoint2,
  normalizeVector2,
  vectorBetween,
} from './primitives'

export type ArcDirection2 = 'counterclockwise' | 'clockwise'

export type TangentConstruction2 =
  | { readonly kind: 'none' }
  | { readonly kind: 'one'; readonly lines: readonly [Line2] }
  | { readonly kind: 'two'; readonly lines: readonly [Line2, Line2]; readonly points: readonly [Point2, Point2] }

export interface ArcMeasurements2 {
  readonly radius: number
  readonly sweepRadians: number
  readonly sweepDegrees: number
  readonly length: number
}

export interface SectorMeasurements2 extends ArcMeasurements2 {
  readonly area: number
  readonly chordLength: number
}

export interface AngleMeasurements2 {
  readonly radians: number
  readonly degrees: number
  readonly reflexRadians: number
  readonly reflexDegrees: number
}

export interface StarPolygonMeasurements2 {
  readonly vertexCount: number
  readonly step: number
  readonly perimeter: number
  /** Signed shoelace area; for self-intersecting stars this is algebraic area. */
  readonly algebraicArea: number
}

function assertTolerance(tolerance: number): void {
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new Geometry2DError('Tolerance must be finite and positive')
  }
}

function distance(first: Point2, second: Point2): number {
  return Math.hypot(second[0] - first[0], second[1] - first[1])
}

function vectorCross(first: Vector2, second: Vector2): number {
  return first[0] * second[1] - first[1] * second[0]
}

function normalizeAnglePositive(angle: number): number {
  const full = Math.PI * 2
  return ((angle % full) + full) % full
}

function gcd(first: number, second: number): number {
  let a = first
  let b = second
  while (b !== 0) {
    const remainder = a % b
    a = b
    b = remainder
  }
  return a
}

function directionBetween(first: Point2, second: Point2): Vector2 {
  return normalizeVector2(vectorBetween(first, second))
}

/** Create an arc using a center and two points on its circumference. */
export function createArc2(
  center: Point2,
  startPoint: Point2,
  endPoint: Point2,
  direction: ArcDirection2 = 'counterclockwise',
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Arc2 {
  assertTolerance(tolerance)
  const radius = distance(center, startPoint)
  const endRadius = distance(center, endPoint)
  if (!Number.isFinite(radius) || radius <= tolerance) {
    throw new Geometry2DError('Arc radius must be positive and greater than tolerance')
  }
  if (Math.abs(radius - endRadius) > tolerance * Math.max(1, radius)) {
    throw new Geometry2DError('Arc start and end points must lie on the same circle')
  }
  const startAngleRadians = Math.atan2(startPoint[1] - center[1], startPoint[0] - center[0])
  const endAngleRadians = Math.atan2(endPoint[1] - center[1], endPoint[0] - center[0])
  let sweepRadians = direction === 'counterclockwise'
    ? normalizeAnglePositive(endAngleRadians - startAngleRadians)
    : -normalizeAnglePositive(startAngleRadians - endAngleRadians)
  if (Math.abs(sweepRadians) <= tolerance) {
    throw new Geometry2DError('An arc must have a non-zero angular sweep')
  }
  if (Math.abs(sweepRadians) >= Math.PI * 2 - tolerance) {
    throw new Geometry2DError('A full circle should be represented as a circle, not an arc')
  }
  return { kind: 'arc', center: createPoint2(center[0], center[1]), radius, startAngleRadians, sweepRadians }
}

/** Create a sector using a center and two points on its circular boundary. */
export function createSector2(
  center: Point2,
  startPoint: Point2,
  endPoint: Point2,
  direction: ArcDirection2 = 'counterclockwise',
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Sector2 {
  const arc = createArc2(center, startPoint, endPoint, direction, tolerance)
  return {
    kind: 'sector',
    center: arc.center,
    radius: arc.radius,
    startAngleRadians: arc.startAngleRadians,
    sweepRadians: arc.sweepRadians,
  }
}

/** Build a single closed star traversal (for example, 5 points with step 2). */
export function createRegularStarPolygon2(
  center: Point2,
  circumradius: number,
  sideCount: number,
  step = 2,
  rotationRadians = 0,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): StarPolygon2 {
  assertTolerance(tolerance)
  if (!Number.isFinite(center[0]) || !Number.isFinite(center[1])) {
    throw new Geometry2DError('Star center must contain finite coordinates')
  }
  if (!Number.isFinite(circumradius) || circumradius <= tolerance) {
    throw new Geometry2DError('Star circumradius must be finite and greater than tolerance')
  }
  if (!Number.isInteger(sideCount) || sideCount < 5 || sideCount > MAX_POLYGON_VERTICES) {
    throw new Geometry2DError('A regular star needs an integer side count from 5 to ' + MAX_POLYGON_VERTICES)
  }
  if (!Number.isInteger(step) || step < 2 || step >= sideCount / 2) {
    throw new Geometry2DError('Star step must be an integer from 2 to less than half the side count')
  }
  if (gcd(sideCount, step) !== 1) {
    throw new Geometry2DError('Star step and side count must be coprime to form one closed traversal')
  }
  if (!Number.isFinite(rotationRadians)) {
    throw new Geometry2DError('Star rotation must be finite')
  }

  const vertices = Array.from({ length: sideCount }, (_, index) => {
    const vertexIndex = (index * step) % sideCount
    const angle = rotationRadians + (2 * Math.PI * vertexIndex) / sideCount
    return [
      center[0] + circumradius * Math.cos(angle),
      center[1] + circumradius * Math.sin(angle),
    ] as Point2
  })
  return {
    kind: 'star-polygon',
    center: createPoint2(center[0], center[1]),
    circumradius,
    sideCount,
    step,
    vertices,
  }
}

/** Measure the smaller angle and its reflex complement at a three-point vertex. */
export function measureAngle2(
  firstPoint: Point2,
  vertex: Point2,
  secondPoint: Point2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): AngleMeasurements2 {
  assertTolerance(tolerance)
  const first = directionBetween(vertex, firstPoint)
  const second = directionBetween(vertex, secondPoint)
  const radians = Math.atan2(Math.abs(vectorCross(first, second)), first[0] * second[0] + first[1] * second[1])
  const reflexRadians = Math.PI * 2 - radians
  return {
    radians,
    degrees: radians * 180 / Math.PI,
    reflexRadians,
    reflexDegrees: reflexRadians * 180 / Math.PI,
  }
}

export function createAngle2(
  firstPoint: Point2,
  vertex: Point2,
  secondPoint: Point2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Angle2 {
  const measured = measureAngle2(firstPoint, vertex, secondPoint, tolerance)
  return {
    kind: 'angle',
    firstPoint: createPoint2(firstPoint[0], firstPoint[1]),
    vertex: createPoint2(vertex[0], vertex[1]),
    secondPoint: createPoint2(secondPoint[0], secondPoint[1]),
    radians: measured.radians,
  }
}

/** Return one or two tangent lines from an external point to a circle. */
export function tangentLinesFromPoint2(
  circle: Circle2,
  point: Point2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): TangentConstruction2 {
  assertTolerance(tolerance)
  const offset = vectorBetween(circle.center, point)
  const centerDistance = Math.hypot(offset[0], offset[1])
  const scale = Math.max(1, circle.radius, centerDistance)
  if (centerDistance < circle.radius - tolerance * scale) return { kind: 'none' }

  if (Math.abs(centerDistance - circle.radius) <= tolerance * scale) {
    const radiusDirection = normalizeVector2(offset, tolerance)
    const tangentDirection: Vector2 = [-radiusDirection[1], radiusDirection[0]]
    return { kind: 'one', lines: [createLine2(point, tangentDirection, tolerance)] }
  }

  const baseScale = (circle.radius * circle.radius) / (centerDistance * centerDistance)
  const base: Point2 = [
    circle.center[0] + offset[0] * baseScale,
    circle.center[1] + offset[1] * baseScale,
  ]
  const perpendicular: Vector2 = [-offset[1], offset[0]]
  const tangentScale = circle.radius * Math.sqrt(Math.max(0, centerDistance * centerDistance - circle.radius * circle.radius)) /
    (centerDistance * centerDistance)
  const firstPoint: Point2 = [
    base[0] + perpendicular[0] * tangentScale,
    base[1] + perpendicular[1] * tangentScale,
  ]
  const secondPoint: Point2 = [
    base[0] - perpendicular[0] * tangentScale,
    base[1] - perpendicular[1] * tangentScale,
  ]
  return {
    kind: 'two',
    points: [firstPoint, secondPoint],
    lines: [
      createLine2(point, vectorBetween(point, firstPoint), tolerance),
      createLine2(point, vectorBetween(point, secondPoint), tolerance),
    ],
  }
}

/** Construct the tangent at a point already on a circle. */
export function tangentLineAtPoint2(
  circle: Circle2,
  point: Point2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): Line2 {
  assertTolerance(tolerance)
  const radialDistance = distance(circle.center, point)
  if (Math.abs(radialDistance - circle.radius) > tolerance * Math.max(1, circle.radius)) {
    throw new Geometry2DError('The tangent point must lie on the circle')
  }
  const radial = normalizeVector2(vectorBetween(circle.center, point), tolerance)
  return createLine2(point, [-radial[1], radial[0]], tolerance)
}

export function measureArc2(arc: Arc2): ArcMeasurements2 {
  if (
    !Number.isFinite(arc.radius) ||
    arc.radius <= 0 ||
    !Number.isFinite(arc.sweepRadians) ||
    Math.abs(arc.sweepRadians) <= DEFAULT_GEOMETRY_TOLERANCE ||
    Math.abs(arc.sweepRadians) >= Math.PI * 2
  ) {
    throw new Geometry2DError('Arc must have a positive radius and a finite non-zero sweep smaller than a full circle')
  }
  return {
    radius: arc.radius,
    sweepRadians: arc.sweepRadians,
    sweepDegrees: arc.sweepRadians * 180 / Math.PI,
    length: arc.radius * Math.abs(arc.sweepRadians),
  }
}

export function measureSector2(sector: Sector2): SectorMeasurements2 {
  if (
    !Number.isFinite(sector.radius) ||
    sector.radius <= 0 ||
    !Number.isFinite(sector.sweepRadians) ||
    Math.abs(sector.sweepRadians) <= DEFAULT_GEOMETRY_TOLERANCE ||
    Math.abs(sector.sweepRadians) >= Math.PI * 2
  ) {
    throw new Geometry2DError('Sector must have a positive radius and a finite non-zero sweep smaller than a full circle')
  }
  const sweep = Math.abs(sector.sweepRadians)
  return {
    radius: sector.radius,
    sweepRadians: sector.sweepRadians,
    sweepDegrees: sector.sweepRadians * 180 / Math.PI,
    length: sector.radius * sweep,
    area: sector.radius * sector.radius * sweep / 2,
    chordLength: 2 * sector.radius * Math.sin(sweep / 2),
  }
}

export function measureStarPolygon2(star: StarPolygon2): StarPolygonMeasurements2 {
  if (
    star.vertices.length !== star.sideCount ||
    !Number.isInteger(star.sideCount) ||
    star.sideCount < 5 ||
    star.sideCount > MAX_POLYGON_VERTICES ||
    !Number.isInteger(star.step) ||
    star.step < 2 ||
    star.step >= star.sideCount / 2 ||
    gcd(star.sideCount, star.step) !== 1 ||
    !Number.isFinite(star.center[0]) ||
    !Number.isFinite(star.center[1])
  ) {
    throw new Geometry2DError('Star polygon metadata is inconsistent')
  }
  let perimeter = 0
  let twiceArea = 0
  for (let index = 0; index < star.vertices.length; index += 1) {
    const current = star.vertices[index]
    const next = star.vertices[(index + 1) % star.vertices.length]
    if (
      !Number.isFinite(current[0]) ||
      !Number.isFinite(current[1]) ||
      !Number.isFinite(next[0]) ||
      !Number.isFinite(next[1])
    ) {
      throw new Geometry2DError('Star polygon vertices must be finite')
    }
    perimeter += distance(current, next)
    const localX = current[0] - star.center[0]
    const localY = current[1] - star.center[1]
    const nextX = next[0] - star.center[0]
    const nextY = next[1] - star.center[1]
    twiceArea += localX * nextY - nextX * localY
  }
  return {
    vertexCount: star.sideCount,
    step: star.step,
    perimeter,
    algebraicArea: twiceArea / 2,
  }
}

/** Return a tangent construction and preserve explicit no-tangent/tangent states. */
export function tangentLinesForCircle2(
  circle: Circle2,
  point: Point2,
  tolerance = DEFAULT_GEOMETRY_TOLERANCE,
): TangentConstruction2 {
  return tangentLinesFromPoint2(circle, point, tolerance)
}

