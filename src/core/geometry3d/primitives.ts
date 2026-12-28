import {
  DEFAULT_GEOMETRY3D_TOLERANCE,
  Geometry3DError,
  MAX_MESH_VERTICES,
  type Box3,
  type Cone3,
  type Cylinder3,
  type Line3,
  type Plane3,
  type Point3,
  type PolyhedralMesh3,
  type Ray3,
  type Segment3,
  type Sphere3,
  type Vector3,
} from './types'
import { assertFinitePoint3, distanceBetweenPoints3, normalizeVector3, subtractPoints3 } from './vector'

function assertTolerance(tolerance: number): void {
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new Geometry3DError('Tolerance must be finite and positive')
  }
}

export function createLine3(
  point: Point3,
  direction: Vector3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): Line3 {
  assertTolerance(tolerance)
  assertFinitePoint3(point, 'Line point')
  return { kind: 'line3', point: [...point] as Point3, direction: normalizeVector3(direction, tolerance) }
}

export function lineThroughPoints3(
  first: Point3,
  second: Point3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): Line3 {
  return createLine3(first, subtractPoints3(second, first), tolerance)
}

export function createRay3(
  origin: Point3,
  direction: Vector3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): Ray3 {
  assertTolerance(tolerance)
  assertFinitePoint3(origin, 'Ray origin')
  return { kind: 'ray3', origin: [...origin] as Point3, direction: normalizeVector3(direction, tolerance) }
}

export function createSegment3(
  start: Point3,
  end: Point3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): Segment3 {
  const length = distanceBetweenPoints3(start, end)
  if (!Number.isFinite(tolerance) || tolerance <= 0 || !Number.isFinite(length) || length <= tolerance) {
    throw new Geometry3DError('A segment must have positive length above tolerance')
  }
  return { kind: 'segment3', start: [...start] as Point3, end: [...end] as Point3, length }
}

export function createPlane3(
  point: Point3,
  normal: Vector3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): Plane3 {
  assertTolerance(tolerance)
  assertFinitePoint3(point, 'Plane point')
  return { kind: 'plane3', point: [...point] as Point3, normal: normalizeVector3(normal, tolerance) }
}

export function planeThroughPoints3(
  first: Point3,
  second: Point3,
  third: Point3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): Plane3 {
  const a = subtractPoints3(second, first)
  const b = subtractPoints3(third, first)
  const normal: Vector3 = [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
  return createPlane3(first, normal, tolerance)
}

export function createSphere3(
  center: Point3,
  radius: number,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): Sphere3 {
  assertTolerance(tolerance)
  assertFinitePoint3(center, 'Sphere center')
  if (!Number.isFinite(radius) || radius <= tolerance) {
    throw new Geometry3DError('Sphere radius must be finite and greater than tolerance')
  }
  return { kind: 'sphere3', center: [...center] as Point3, radius }
}

export function createBox3(center: Point3, size: Vector3, tolerance = DEFAULT_GEOMETRY3D_TOLERANCE): Box3 {
  assertTolerance(tolerance)
  assertFinitePoint3(center, 'Box center')
  if (size.some((dimension) => !Number.isFinite(dimension) || dimension <= tolerance)) {
    throw new Geometry3DError('Box dimensions must be finite and greater than tolerance')
  }
  return { kind: 'box3', center: [...center] as Point3, size: [...size] as Vector3 }
}

export function createCylinder3(
  start: Point3,
  end: Point3,
  radius: number,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): Cylinder3 {
  assertTolerance(tolerance)
  const height = distanceBetweenPoints3(start, end)
  if (!Number.isFinite(height) || height <= tolerance) throw new Geometry3DError('Cylinder axis must have positive length')
  if (!Number.isFinite(radius) || radius <= tolerance) {
    throw new Geometry3DError('Cylinder radius must be finite and greater than tolerance')
  }
  return { kind: 'cylinder3', start: [...start] as Point3, end: [...end] as Point3, radius }
}

export function createCone3(
  apex: Point3,
  baseCenter: Point3,
  baseRadius: number,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): Cone3 {
  assertTolerance(tolerance)
  const height = distanceBetweenPoints3(apex, baseCenter)
  if (!Number.isFinite(height) || height <= tolerance) {
    throw new Geometry3DError('Cone height must be positive')
  }
  if (!Number.isFinite(baseRadius) || baseRadius <= tolerance) {
    throw new Geometry3DError('Cone base radius must be finite and greater than tolerance')
  }
  return {
    kind: 'cone3',
    apex: [...apex] as Point3,
    baseCenter: [...baseCenter] as Point3,
    baseRadius,
  }
}


/** Convert an axis-aligned box into a closed indexed mesh with outward face winding. */
export function createBoxMesh3(
  id: string,
  name: string,
  box: Box3,
): PolyhedralMesh3 {
  const [width, height, depth] = box.size
  if ([width, height, depth].some((value) => !Number.isFinite(value) || value <= 0)) {
    throw new Geometry3DError('Box dimensions must be finite and positive')
  }
  assertFinitePoint3(box.center, 'Box center')
  const x = width / 2
  const y = height / 2
  const z = depth / 2
  const [cx, cy, cz] = box.center
  const vertices: Point3[] = [
    [cx - x, cy - y, cz - z],
    [cx + x, cy - y, cz - z],
    [cx + x, cy + y, cz - z],
    [cx - x, cy + y, cz - z],
    [cx - x, cy - y, cz + z],
    [cx + x, cy - y, cz + z],
    [cx + x, cy + y, cz + z],
    [cx - x, cy + y, cz + z],
  ]
  const faces = [
    [0, 3, 2, 1],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [2, 3, 7, 6],
    [3, 0, 4, 7],
  ]
  return { kind: 'polyhedral-mesh3', id, name, vertices, faces }
}

function orthonormalBasis(axis: Vector3, tolerance: number): readonly [Vector3, Vector3, Vector3] {
  const normal = normalizeVector3(axis, tolerance)
  const reference: Vector3 = Math.abs(normal[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]
  const uRaw: Vector3 = [
    normal[1] * reference[2] - normal[2] * reference[1],
    normal[2] * reference[0] - normal[0] * reference[2],
    normal[0] * reference[1] - normal[1] * reference[0],
  ]
  const u = normalizeVector3(uRaw, tolerance)
  const v: Vector3 = [
    normal[1] * u[2] - normal[2] * u[1],
    normal[2] * u[0] - normal[0] * u[2],
    normal[0] * u[1] - normal[1] * u[0],
  ]
  return [u, v, normal]
}

function offsetPoint(center: Point3, first: Vector3, firstScale: number, second: Vector3, secondScale: number): Point3 {
  return [
    center[0] + first[0] * firstScale + second[0] * secondScale,
    center[1] + first[1] * firstScale + second[1] * secondScale,
    center[2] + first[2] * firstScale + second[2] * secondScale,
  ]
}

/** Generate an indexed, closed regular prism whose bottom-center is baseCenter. */
export function createRegularPrismMesh3(
  id: string,
  name: string,
  baseCenter: Point3,
  circumradius: number,
  sideCount: number,
  height: number,
  axis: Vector3 = [0, 0, 1],
  rotationRadians = 0,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): PolyhedralMesh3 {
  assertTolerance(tolerance)
  assertFinitePoint3(baseCenter, 'Prism base center')
  if (!Number.isInteger(sideCount) || sideCount < 3 || sideCount > 512) {
    throw new Geometry3DError('A regular prism needs an integer side count from 3 to 512')
  }
  if (!Number.isFinite(circumradius) || circumradius <= tolerance) {
    throw new Geometry3DError('Prism circumradius must be finite and greater than tolerance')
  }
  if (!Number.isFinite(height) || height <= tolerance) {
    throw new Geometry3DError('Prism height must be finite and greater than tolerance')
  }
  if (!Number.isFinite(rotationRadians)) throw new Geometry3DError('Prism rotation must be finite')

  const [u, v, normal] = orthonormalBasis(axis, tolerance)
  const vertices: Point3[] = []
  for (let layer = 0; layer < 2; layer += 1) {
    const center = offsetPoint(baseCenter, normal, layer * height, u, 0)
    for (let index = 0; index < sideCount; index += 1) {
      const angle = rotationRadians + (2 * Math.PI * index) / sideCount
      vertices.push(offsetPoint(center, u, circumradius * Math.cos(angle), v, circumradius * Math.sin(angle)))
    }
  }

  const faces: number[][] = []
  for (let index = 0; index < sideCount; index += 1) {
    const next = (index + 1) % sideCount
    faces.push([index, next, sideCount + next, sideCount + index])
  }
  faces.push(Array.from({ length: sideCount }, (_, index) => sideCount - 1 - index))
  faces.push(Array.from({ length: sideCount }, (_, index) => sideCount + index))

  return { kind: 'polyhedral-mesh3', id, name, vertices, faces }
}

/** Generate an indexed, closed regular pyramid with a regular polygon base. */
export function createRegularPyramidMesh3(
  id: string,
  name: string,
  baseCenter: Point3,
  circumradius: number,
  sideCount: number,
  height: number,
  axis: Vector3 = [0, 0, 1],
  rotationRadians = 0,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): PolyhedralMesh3 {
  assertTolerance(tolerance)
  assertFinitePoint3(baseCenter, 'Pyramid base center')
  if (!Number.isInteger(sideCount) || sideCount < 3 || sideCount > 512) {
    throw new Geometry3DError('A regular pyramid needs an integer side count from 3 to 512')
  }
  if (!Number.isFinite(circumradius) || circumradius <= tolerance) {
    throw new Geometry3DError('Pyramid circumradius must be finite and greater than tolerance')
  }
  if (!Number.isFinite(height) || height <= tolerance) {
    throw new Geometry3DError('Pyramid height must be finite and greater than tolerance')
  }
  if (!Number.isFinite(rotationRadians)) throw new Geometry3DError('Pyramid rotation must be finite')

  const [u, v, normal] = orthonormalBasis(axis, tolerance)
  const vertices: Point3[] = []
  for (let index = 0; index < sideCount; index += 1) {
    const angle = rotationRadians + (2 * Math.PI * index) / sideCount
    vertices.push(offsetPoint(baseCenter, u, circumradius * Math.cos(angle), v, circumradius * Math.sin(angle)))
  }
  const apex: Point3 = [
    baseCenter[0] + normal[0] * height,
    baseCenter[1] + normal[1] * height,
    baseCenter[2] + normal[2] * height,
  ]
  vertices.push(apex)

  const faces: number[][] = [
    Array.from({ length: sideCount }, (_, index) => sideCount - 1 - index),
  ]
  for (let index = 0; index < sideCount; index += 1) {
    faces.push([index, (index + 1) % sideCount, sideCount])
  }
  if (vertices.length > MAX_MESH_VERTICES) throw new Geometry3DError('Generated pyramid exceeds mesh vertex limit')

  return { kind: 'polyhedral-mesh3', id, name, vertices, faces }
}
