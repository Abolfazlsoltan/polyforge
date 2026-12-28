/**
 * Renderer-independent 3D geometry contracts.
 *
 * Coordinates use a right-handed Cartesian system (+X right, +Y up, +Z out).
 * Angles are radians, dimensions are unit-neutral, and no display rounding is
 * performed in core calculations.
 */
export type Point3 = readonly [x: number, y: number, z: number]
export type Vector3 = readonly [x: number, y: number, z: number]

/** Editable object transform, expressed in world translation, radians, and uniform positive scale. */
export interface Geometry3DTransform {
  readonly translation: Vector3
  readonly rotationRadians: Vector3
  readonly uniformScale: number
}

export const IDENTITY_GEOMETRY3D_TRANSFORM: Geometry3DTransform = {
  translation: [0, 0, 0],
  rotationRadians: [0, 0, 0],
  uniformScale: 1,
}
export type Matrix4Tuple = readonly [
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
  number, number, number, number,
]

export const DEFAULT_GEOMETRY3D_TOLERANCE = 1e-9
export const MAX_MESH_VERTICES = 10000

export class Geometry3DError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'Geometry3DError'
  }
}

export interface Line3 {
  readonly kind: 'line3'
  readonly point: Point3
  readonly direction: Vector3
}

export interface Ray3 {
  readonly kind: 'ray3'
  readonly origin: Point3
  readonly direction: Vector3
}

export interface Segment3 {
  readonly kind: 'segment3'
  readonly start: Point3
  readonly end: Point3
  readonly length: number
}

export interface Plane3 {
  readonly kind: 'plane3'
  readonly point: Point3
  /** Unit-length plane normal. */
  readonly normal: Vector3
}

export interface Sphere3 {
  readonly kind: 'sphere3'
  readonly center: Point3
  readonly radius: number
}

export interface Box3 {
  readonly kind: 'box3'
  readonly center: Point3
  /** Positive full dimensions along X, Y, and Z. */
  readonly size: Vector3
}

export interface Cylinder3 {
  readonly kind: 'cylinder3'
  readonly start: Point3
  readonly end: Point3
  readonly radius: number
}

export interface Cone3 {
  readonly kind: 'cone3'
  readonly apex: Point3
  readonly baseCenter: Point3
  readonly baseRadius: number
}

/** Indexed polygon mesh; face winding is expected to point outward. */
export interface PolyhedralMesh3 {
  readonly kind: 'polyhedral-mesh3'
  readonly id: string
  readonly name: string
  readonly vertices: readonly Point3[]
  readonly faces: readonly (readonly number[])[]
}

export type SolidPrimitive3 = Sphere3 | Box3 | Cylinder3 | Cone3 | PolyhedralMesh3
