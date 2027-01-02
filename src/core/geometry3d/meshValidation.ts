import { measurePolyhedralMesh3, type PolyhedralMeshMeasurements3 } from './measurements'
import { crossProduct3, dotProduct3, subtractPoints3 } from './vector'
import { DEFAULT_GEOMETRY3D_TOLERANCE, Geometry3DError, type PolyhedralMesh3, type Point3 } from './types'

export interface ConvexMeshValidationIssue {
  readonly code: 'invalid-mesh' | 'non-planar-face' | 'non-convex'
  readonly message: string
  readonly faceIndex?: number
  readonly vertexIndex?: number
}

export type ConvexMeshValidationResult =
  | {
      readonly status: 'valid'
      readonly vertexCount: number
      readonly faceCount: number
      readonly signedVolume: number
    }
  | {
      readonly status: 'invalid'
      readonly issues: readonly ConvexMeshValidationIssue[]
    }

/**
 * Preflight a closed indexed mesh for convex Boolean operands.
 *
 * Verifies the existing closed-manifold, winding, finite-volume contract,
 * planar polygon faces, and the supporting-half-space condition for every
 * face. It does not repair meshes or perform Boolean operations.
 */
export function validateConvexPolyhedralMesh3(
  mesh: PolyhedralMesh3,
  tolerance = DEFAULT_GEOMETRY3D_TOLERANCE,
): ConvexMeshValidationResult {
  let measurements: PolyhedralMeshMeasurements3
  try {
    measurements = measurePolyhedralMesh3(mesh, tolerance)
  } catch (error) {
    if (!(error instanceof Geometry3DError)) throw error
    return {
      status: 'invalid',
      issues: [{ code: 'invalid-mesh', message: error.message }],
    }
  }

  const reference = mesh.vertices[0]
  const coordinateScale = Math.max(
    tolerance,
    ...mesh.vertices.map((point) => Math.hypot(
      point[0] - reference[0],
      point[1] - reference[1],
      point[2] - reference[2],
    )),
  )
  const planeTolerance = tolerance * Math.max(1, coordinateScale)
  const orientation = Math.sign(measurements.signedVolume)

  for (let faceIndex = 0; faceIndex < mesh.faces.length; faceIndex += 1) {
    const face = mesh.faces[faceIndex]
    const anchor = mesh.vertices[face[0]]
    const normal: [number, number, number] = [0, 0, 0]
    for (let index = 0; index < face.length; index += 1) {
      const first = subtractPoints3(mesh.vertices[face[index]], anchor)
      const second = subtractPoints3(mesh.vertices[face[(index + 1) % face.length]], anchor)
      const edgeCross = crossProduct3(first, second)
      normal[0] += edgeCross[0]
      normal[1] += edgeCross[1]
      normal[2] += edgeCross[2]
    }
    const normalLength = Math.hypot(normal[0], normal[1], normal[2])

    if (normalLength <= tolerance * tolerance || !Number.isFinite(normalLength)) {
      return {
        status: 'invalid',
        issues: [{
          code: 'invalid-mesh',
          message: 'Mesh face ' + faceIndex + ' has no stable plane normal',
          faceIndex,
        }],
      }
    }

    for (const vertexIndex of face) {
      const distance = dotProduct3(
        subtractPoints3(mesh.vertices[vertexIndex], anchor),
        normal,
      ) / normalLength
      if (Math.abs(distance) > planeTolerance) {
        return {
          status: 'invalid',
          issues: [{
            code: 'non-planar-face',
            message: 'Mesh face ' + faceIndex + ' is not planar within tolerance',
            faceIndex,
            vertexIndex,
          }],
        }
      }
    }

    for (let vertexIndex = 0; vertexIndex < mesh.vertices.length; vertexIndex += 1) {
      const distance = dotProduct3(
        subtractPoints3(mesh.vertices[vertexIndex], anchor),
        normal,
      ) / normalLength
      if (orientation * distance > planeTolerance) {
        return {
          status: 'invalid',
          issues: [{
            code: 'non-convex',
            message: 'Vertex ' + vertexIndex + ' lies outside the supporting plane of face ' + faceIndex,
            faceIndex,
            vertexIndex,
          }],
        }
      }
    }
  }

  return {
    status: 'valid',
    vertexCount: measurements.vertexCount,
    faceCount: measurements.faceCount,
    signedVolume: measurements.signedVolume,
  }
}
