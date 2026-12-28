import {
  DEFAULT_GEOMETRY3D_TOLERANCE,
  Geometry3DError,
  type Box3,
  type Cone3,
  type Cylinder3,
  type Point3,
  type PolyhedralMesh3,
  type Sphere3,
  type Vector3,
} from './types'
import { assertFinitePoint3 } from './vector'
import {
  crossProduct3,
  distanceBetweenPoints3,
  dotProduct3,
  subtractPoints3,
} from './vector'

export interface SolidMeasurements3 {
  readonly surfaceArea: number
  readonly volume: number
  readonly centroid: Point3
}

export interface PolyhedralMeshMeasurements3 extends SolidMeasurements3 {
  readonly vertexCount: number
  readonly edgeCount: number
  readonly faceCount: number
  readonly signedVolume: number
}

function assertTolerance(tolerance: number): void {
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new Geometry3DError('Tolerance must be finite and positive')
  }
}

function edgeKey(first: number, second: number): string {
  return first < second ? first + ':' + second : second + ':' + first
}

function triangleArea(first: Point3, second: Point3, third: Point3): number {
  const cross = crossProduct3(subtractPoints3(second, first), subtractPoints3(third, first))
  return Math.hypot(cross[0], cross[1], cross[2]) / 2
}

function assertFiniteMeasurements(result: SolidMeasurements3): SolidMeasurements3 {
  if (
    !Number.isFinite(result.surfaceArea) ||
    !Number.isFinite(result.volume) ||
    result.centroid.some((value) => !Number.isFinite(value))
  ) {
    throw new Geometry3DError('Solid measurement overflowed the numeric range')
  }
  return result
}

export function measureSphere3(sphere: Sphere3): SolidMeasurements3 {
  assertFinitePoint3(sphere.center, 'Sphere center')
  if (!Number.isFinite(sphere.radius) || sphere.radius <= 0) {
    throw new Geometry3DError('Sphere radius must be finite and positive')
  }
  return assertFiniteMeasurements({
    surfaceArea: 4 * Math.PI * sphere.radius ** 2,
    volume: (4 / 3) * Math.PI * sphere.radius ** 3,
    centroid: [...sphere.center] as Point3,
  })
}

export function measureBox3(box: Box3): SolidMeasurements3 {
  assertFinitePoint3(box.center, 'Box center')
  const [x, y, z] = box.size
  if ([x, y, z].some((value) => !Number.isFinite(value) || value <= 0)) {
    throw new Geometry3DError('Box dimensions must be finite and positive')
  }
  return assertFiniteMeasurements({
    surfaceArea: 2 * (x * y + y * z + z * x),
    volume: x * y * z,
    centroid: [...box.center] as Point3,
  })
}

export function measureCylinder3(cylinder: Cylinder3): SolidMeasurements3 {
  const height = distanceBetweenPoints3(cylinder.start, cylinder.end)
  const radius = cylinder.radius
  if (height <= 0 || !Number.isFinite(radius) || radius <= 0) {
    throw new Geometry3DError('Cylinder height and radius must be finite and positive')
  }
  return assertFiniteMeasurements({
    surfaceArea: 2 * Math.PI * radius * (height + radius),
    volume: Math.PI * radius ** 2 * height,
    centroid: [
      (cylinder.start[0] + cylinder.end[0]) / 2,
      (cylinder.start[1] + cylinder.end[1]) / 2,
      (cylinder.start[2] + cylinder.end[2]) / 2,
    ],
  })
}

export function measureCone3(cone: Cone3): SolidMeasurements3 {
  const height = distanceBetweenPoints3(cone.apex, cone.baseCenter)
  const radius = cone.baseRadius
  if (height <= 0 || !Number.isFinite(radius) || radius <= 0) {
    throw new Geometry3DError('Cone height and base radius must be finite and positive')
  }
  const slantHeight = Math.hypot(height, radius)
  const centroidFromBase = height / 4
  const direction: Vector3 = [
    (cone.apex[0] - cone.baseCenter[0]) / height,
    (cone.apex[1] - cone.baseCenter[1]) / height,
    (cone.apex[2] - cone.baseCenter[2]) / height,
  ]
  return assertFiniteMeasurements({
    surfaceArea: Math.PI * radius * (radius + slantHeight),
    volume: (Math.PI * radius ** 2 * height) / 3,
    centroid: [
      cone.baseCenter[0] + direction[0] * centroidFromBase,
      cone.baseCenter[1] + direction[1] * centroidFromBase,
      cone.baseCenter[2] + direction[2] * centroidFromBase,
    ],
  })
}

/**
 * Validate and measure a closed indexed mesh.
 *
 * The algorithm triangulates polygon faces from their first vertex. It uses
 * coordinates relative to the first mesh vertex for stable volume/centroid
 * calculations when the object is far from the world origin.
 */
export function measurePolyhedralMesh3(
  mesh: PolyhedralMesh3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): PolyhedralMeshMeasurements3 {
  assertTolerance(tolerance)
  const vertices = mesh.vertices
  const faces = mesh.faces
  if (vertices.length < 4) throw new Geometry3DError('A closed 3D mesh needs at least four vertices')
  if (faces.length < 4) throw new Geometry3DError('A closed 3D mesh needs at least four faces')

  for (let index = 0; index < vertices.length; index += 1) {
    const point = vertices[index]
    if (
      point.length !== 3 ||
      !Number.isFinite(point[0]) ||
      !Number.isFinite(point[1]) ||
      !Number.isFinite(point[2])
    ) {
      throw new Geometry3DError('Mesh vertex ' + index + ' must contain finite coordinates')
    }
  }

  const edgeUse = new Map<string, { count: number; directionBalance: number }>()
  const reference = vertices[0]
  let surfaceArea = 0
  let signedVolume = 0
  let centroidX = 0
  let centroidY = 0
  let centroidZ = 0

  faces.forEach((face, faceIndex) => {
    if (face.length < 3) {
      throw new Geometry3DError('Mesh face ' + faceIndex + ' needs at least three vertices')
    }
    const seen = new Set<number>()
    for (const index of face) {
      if (!Number.isInteger(index) || index < 0 || index >= vertices.length) {
        throw new Geometry3DError('Mesh face ' + faceIndex + ' references invalid vertex index')
      }
      if (seen.has(index)) throw new Geometry3DError('Mesh face ' + faceIndex + ' repeats a vertex')
      seen.add(index)
    }

    for (let edgeIndex = 0; edgeIndex < face.length; edgeIndex += 1) {
      const first = face[edgeIndex]
      const second = face[(edgeIndex + 1) % face.length]
      const key = edgeKey(first, second)
      const current = edgeUse.get(key) ?? { count: 0, directionBalance: 0 }
      current.count += 1
      current.directionBalance += first < second ? 1 : -1
      if (current.count > 2) throw new Geometry3DError('Mesh is non-manifold: an edge belongs to more than two faces')
      edgeUse.set(key, current)
    }

    const anchor = vertices[face[0]]
    let faceArea = 0
    for (let index = 1; index < face.length - 1; index += 1) {
      const second = vertices[face[index]]
      const third = vertices[face[index + 1]]
      faceArea += triangleArea(anchor, second, third)

      const a = subtractPoints3(anchor, reference)
      const b = subtractPoints3(second, reference)
      const c = subtractPoints3(third, reference)
      const tetraVolume = dotProduct3(a, crossProduct3(b, c)) / 6
      signedVolume += tetraVolume
      centroidX += tetraVolume * (a[0] + b[0] + c[0]) / 4
      centroidY += tetraVolume * (a[1] + b[1] + c[1]) / 4
      centroidZ += tetraVolume * (a[2] + b[2] + c[2]) / 4
    }

    if (!Number.isFinite(faceArea) || faceArea <= tolerance ** 2) {
      throw new Geometry3DError('Mesh face ' + faceIndex + ' is degenerate')
    }
    surfaceArea += faceArea
  })

  for (const use of edgeUse.values()) {
    if (use.count !== 2) throw new Geometry3DError('Mesh is not closed: every edge must belong to exactly two faces')
    if (use.directionBalance !== 0) {
      throw new Geometry3DError('Mesh face winding is inconsistent across a shared edge')
    }
  }

  const coordinateScale = Math.max(
    tolerance,
    ...vertices.map((point) => distanceBetweenPoints3(point, reference)),
  )
  if (Math.abs(signedVolume) <= tolerance * coordinateScale ** 2) {
    throw new Geometry3DError('Mesh must enclose a non-zero volume')
  }

  const centroid: Point3 = [
    reference[0] + centroidX / signedVolume,
    reference[1] + centroidY / signedVolume,
    reference[2] + centroidZ / signedVolume,
  ]

  return {
    vertexCount: vertices.length,
    edgeCount: edgeUse.size,
    faceCount: faces.length,
    surfaceArea,
    signedVolume,
    volume: Math.abs(signedVolume),
    centroid,
  }
}
