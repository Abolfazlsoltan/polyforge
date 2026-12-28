/**
 * Renderer-independent geometric contracts for the 2D construction workspace.
 *
 * Coordinates use a right-handed Cartesian plane (+X right, +Y up).
 * Angles are radians in core APIs unless a property explicitly says degrees.
 * No document units are assumed: callers provide the unit scale.
 */

export type Point2 = readonly [x: number, y: number]
export type Vector2 = readonly [x: number, y: number]

export interface Line2 {
  readonly kind: 'line'
  /** A point on the infinite line. */
  readonly point: Point2
  /** Unit-length direction vector. */
  readonly direction: Vector2
}

export interface Ray2 {
  readonly kind: 'ray'
  readonly origin: Point2
  /** Unit-length direction vector. */
  readonly direction: Vector2
}

export interface Segment2 {
  readonly kind: 'segment'
  readonly start: Point2
  readonly end: Point2
  readonly length: number
}

export interface Circle2 {
  readonly kind: 'circle'
  readonly center: Point2
  readonly radius: number
}

export interface Polygon2 {
  readonly kind: 'polygon'
  /** Ordered vertices; positive signed area means counter-clockwise winding. */
  readonly vertices: readonly Point2[]
}

export interface Triangle2 {
  readonly kind: 'triangle'
  /** Vertices are ordered; positive signed area means counter-clockwise winding. */
  readonly vertices: readonly [Point2, Point2, Point2]
}

export interface Arc2 {
  readonly kind: 'arc'
  readonly center: Point2
  readonly radius: number
  readonly startAngleRadians: number
  /** Signed sweep; positive is counter-clockwise and negative is clockwise. */
  readonly sweepRadians: number
}

export interface Sector2 {
  readonly kind: 'sector'
  readonly center: Point2
  readonly radius: number
  readonly startAngleRadians: number
  /** Signed sweep; positive is counter-clockwise and negative is clockwise. */
  readonly sweepRadians: number
}

export interface StarPolygon2 {
  readonly kind: 'star-polygon'
  readonly center: Point2
  readonly circumradius: number
  readonly sideCount: number
  readonly step: number
  /** Vertices in traversal order; the path is intentionally self-intersecting. */
  readonly vertices: readonly Point2[]
}

export interface Angle2 {
  readonly kind: 'angle'
  readonly firstPoint: Point2
  readonly vertex: Point2
  readonly secondPoint: Point2
  /** Smaller unsigned angle between the two rays, in radians. */
  readonly radians: number
}

export class Geometry2DError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'Geometry2DError'
  }
}

export const DEFAULT_GEOMETRY_TOLERANCE = 1e-9

/** Upper bound keeps O(n²) simple-polygon validation responsive on mobile. */
export const MAX_POLYGON_VERTICES = 512

export type Polygonal2 = Polygon2 | Triangle2
