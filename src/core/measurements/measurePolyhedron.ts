import type { PolyhedronDefinition, Vector3Tuple } from '../polyhedra/platonicSolids'

/**
 * Measurements for a closed polyhedron.
 *
 * Assumptions:
 * - The mesh is closed: every edge is shared by exactly two faces.
 * - Faces are planar convex polygons, wound counter-clockwise when viewed
 *   from the outside. Inward winding yields a negative `signedVolume`.
 * - The solid encloses a non-zero volume. The centroid is the center of volume.
 *
 * Polygon faces are triangulated with a fan from their first vertex. The
 * input definition is never mutated.
 */
export interface PolyhedronMeasurements {
  readonly vertexCount: number
  readonly edgeCount: number
  readonly faceCount: number
  readonly eulerCharacteristic: number
  readonly surfaceArea: number
  readonly signedVolume: number
  readonly volume: number
  readonly centroid: Vector3Tuple
}

export class PolyhedronMeasureError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PolyhedronMeasureError'
  }
}

const VOLUME_EPSILON = 1e-9
const AREA_EPSILON = 1e-9

function cross(a: Vector3Tuple, b: Vector3Tuple): Vector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

function dot(a: Vector3Tuple, b: Vector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function sub(a: Vector3Tuple, b: Vector3Tuple): Vector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function length(a: Vector3Tuple): number {
  return Math.hypot(a[0], a[1], a[2])
}

function triple(a: Vector3Tuple, b: Vector3Tuple, c: Vector3Tuple): number {
  return dot(a, cross(b, c))
}

function edgeKey(i: number, j: number): string {
  return i < j ? `${i}:${j}` : `${j}:${i}`
}

function assertFiniteVertex(vertex: Vector3Tuple, index: number): void {
  if (
    vertex.length !== 3 ||
    !Number.isFinite(vertex[0]) ||
    !Number.isFinite(vertex[1]) ||
    !Number.isFinite(vertex[2])
  ) {
    throw new PolyhedronMeasureError(`Vertex ${index} has a non-finite coordinate`)
  }
}

function assertVertexIndex(index: number, vertexCount: number, faceIndex: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= vertexCount) {
    throw new PolyhedronMeasureError(
      `Face ${faceIndex} references invalid vertex index ${String(index)}`,
    )
  }
}

/**
 * Measures a polyhedron from its indexed vertices and polygon faces.
 * Throws `PolyhedronMeasureError` when indices are malformed, a face is
 * degenerate, or the mesh is not a closed positive-volume solid.
 */
export function measurePolyhedron(solid: PolyhedronDefinition): PolyhedronMeasurements {
  const vertices = solid.vertices
  const faces = solid.faces

  if (vertices.length < 4) {
    throw new PolyhedronMeasureError('A closed polyhedron needs at least 4 vertices')
  }
  if (faces.length < 4) {
    throw new PolyhedronMeasureError('A closed polyhedron needs at least 4 faces')
  }

  vertices.forEach(assertFiniteVertex)

  const edgeIncidence = new Map<string, number>()
  let surfaceArea = 0
  let signedVolume = 0
  let centroidX = 0
  let centroidY = 0
  let centroidZ = 0

  faces.forEach((face, faceIndex) => {
    if (face.length < 3) {
      throw new PolyhedronMeasureError(`Face ${faceIndex} needs at least 3 vertices`)
    }

    const seen = new Set<number>()
    for (const index of face) {
      assertVertexIndex(index, vertices.length, faceIndex)
      if (seen.has(index)) {
        throw new PolyhedronMeasureError(`Face ${faceIndex} repeats vertex ${index}`)
      }
      seen.add(index)
    }

    for (let i = 0; i < face.length; i += 1) {
      const key = edgeKey(face[i], face[(i + 1) % face.length])
      edgeIncidence.set(key, (edgeIncidence.get(key) ?? 0) + 1)
    }

    const origin = vertices[face[0]]
    let faceArea = 0
    for (let i = 1; i < face.length - 1; i += 1) {
      const b = vertices[face[i]]
      const c = vertices[face[i + 1]]
      faceArea += 0.5 * length(cross(sub(b, origin), sub(c, origin)))
      const tetVolume = triple(origin, b, c) / 6
      signedVolume += tetVolume
      centroidX += tetVolume * (origin[0] + b[0] + c[0])
      centroidY += tetVolume * (origin[1] + b[1] + c[1])
      centroidZ += tetVolume * (origin[2] + b[2] + c[2])
    }

    if (faceArea <= AREA_EPSILON) {
      throw new PolyhedronMeasureError(`Face ${faceIndex} is degenerate`)
    }
    surfaceArea += faceArea
  })

  for (const [edge, count] of edgeIncidence) {
    if (count !== 2) {
      throw new PolyhedronMeasureError(
        `Edge ${edge} is incident to ${count} faces; a closed polyhedron needs 2`,
      )
    }
  }

  if (Math.abs(signedVolume) <= VOLUME_EPSILON) {
    throw new PolyhedronMeasureError('Volume is too small to compute a centroid')
  }

  return {
    vertexCount: vertices.length,
    edgeCount: edgeIncidence.size,
    faceCount: faces.length,
    eulerCharacteristic: vertices.length - edgeIncidence.size + faces.length,
    surfaceArea,
    signedVolume,
    volume: Math.abs(signedVolume),
    centroid: [
      centroidX / (4 * signedVolume),
      centroidY / (4 * signedVolume),
      centroidZ / (4 * signedVolume),
    ],
  }
}
