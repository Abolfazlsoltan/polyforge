import {
  DEFAULT_GEOMETRY3D_TOLERANCE,
  Geometry3DError,
  type Plane3,
  type Point3,
  type PolyhedralMesh3,
  type Vector3,
} from './types'
import {
  crossProduct3,
  dotProduct3,
  distanceBetweenPoints3,
  normalizeVector3,
  scaleVector3,
  subtractPoints3,
} from './vector'
import { measurePolyhedralMesh3 } from './measurements'
import { signedDistancePointToPlane3 } from './intersections'

export type MeshSection3 =
  | { readonly kind: 'none'; readonly points: readonly [] }
  | { readonly kind: 'tangent'; readonly points: readonly Point3[] }
  | { readonly kind: 'loop'; readonly points: readonly Point3[] }

/**
 * Intersect a closed polygon mesh with a plane.
 *
 * The first supported slice targets convex fabrication solids (boxes, prisms and
 * pyramids). Coplanar edges are retained once, vertex hits are deduplicated,
 * and a valid loop is ordered counter-clockwise when viewed along the plane normal.
 */
export function sectionPolyhedralMesh3(
  mesh: PolyhedralMesh3,
  plane: Plane3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): MeshSection3 {
  if (!Number.isFinite(tolerance) || tolerance <= 0) {
    throw new Geometry3DError('Section tolerance must be finite and positive')
  }
  measurePolyhedralMesh3(mesh, tolerance)

  const reference = mesh.vertices[0]
  const scale = Math.max(
    tolerance,
    ...mesh.vertices.map((point) => distanceBetweenPoints3(point, reference)),
  )
  const epsilon = tolerance * scale
  const points: Point3[] = []
  const seenEdges = new Set<string>()

  const addUnique = (point: Point3): void => {
    if (!points.some((existing) => distanceBetweenPoints3(existing, point) <= epsilon)) {
      points.push(point)
    }
  }

  const edgeKey = (a: number, b: number): string => a < b ? a + ':' + b : b + ':' + a

  for (const face of mesh.faces) {
    for (let index = 0; index < face.length; index += 1) {
      const firstIndex = face[index]
      const secondIndex = face[(index + 1) % face.length]
      const key = edgeKey(firstIndex, secondIndex)
      if (seenEdges.has(key)) continue
      seenEdges.add(key)

      const first = mesh.vertices[firstIndex]
      const second = mesh.vertices[secondIndex]
      const firstDistance = signedDistancePointToPlane3(first, plane)
      const secondDistance = signedDistancePointToPlane3(second, plane)
      const firstOnPlane = Math.abs(firstDistance) <= epsilon
      const secondOnPlane = Math.abs(secondDistance) <= epsilon

      if (firstOnPlane && secondOnPlane) {
        addUnique(first)
        addUnique(second)
      } else if (firstOnPlane) {
        addUnique(first)
      } else if (secondOnPlane) {
        addUnique(second)
      } else if ((firstDistance < 0 && secondDistance > 0) || (firstDistance > 0 && secondDistance < 0)) {
        const amount = firstDistance / (firstDistance - secondDistance)
        const delta = subtractPoints3(second, first)
        addUnique([
          first[0] + delta[0] * amount,
          first[1] + delta[1] * amount,
          first[2] + delta[2] * amount,
        ])
      }
    }
  }

  if (points.length === 0) return { kind: 'none', points: [] }
  if (points.length < 3) return { kind: 'tangent', points }

  const centroid: Point3 = [
    points.reduce((sum, point) => sum + point[0], 0) / points.length,
    points.reduce((sum, point) => sum + point[1], 0) / points.length,
    points.reduce((sum, point) => sum + point[2], 0) / points.length,
  ]
  const normal = normalizeVector3(plane.normal, tolerance)
  const referenceAxis: Vector3 = Math.abs(normal[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]
  const u = normalizeVector3(crossProduct3(normal, referenceAxis), tolerance)
  const v = normalizeVector3(crossProduct3(normal, u), tolerance)

  const ordered = points
    .map((point) => {
      const relative = subtractPoints3(point, centroid)
      return {
        point,
        angle: Math.atan2(dotProduct3(relative, v), dotProduct3(relative, u)),
      }
    })
    .sort((first, second) => first.angle - second.angle)
    .map((entry) => entry.point)

  let twiceAreaAlongNormal = 0
  for (let index = 0; index < ordered.length; index += 1) {
    const current = subtractPoints3(ordered[index], centroid)
    const next = subtractPoints3(ordered[(index + 1) % ordered.length], centroid)
    twiceAreaAlongNormal += dotProduct3(crossProduct3(current, next), normal)
  }

  if (Math.abs(twiceAreaAlongNormal) <= tolerance * scale * scale) {
    return { kind: 'tangent', points: ordered }
  }

  if (twiceAreaAlongNormal < 0) ordered.reverse()
  return { kind: 'loop', points: ordered }
}
