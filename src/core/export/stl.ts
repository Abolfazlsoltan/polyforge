import type {
  PolyhedronDefinition,
  PolyhedronFace,
  Vector3Tuple,
} from '../polyhedra/platonicSolids'

export interface StlExportOptions {
  /** Model units to millimetres. Defaults to 1 (model units are treated as millimetres). */
  readonly scaleMmPerUnit?: number
  /** Solid name written into the STL header. Defaults to the polyhedron name. */
  readonly name?: string
}

export type StlExportResult =
  | { readonly status: 'success'; readonly stl: string; readonly triangleCount: number }
  | { readonly status: 'unsupported'; readonly reason: string }

const NORMAL_EPSILON = 1e-12
const AREA_EPSILON = 1e-14

function dot3(a: Vector3Tuple, b: Vector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function centroid3(points: readonly Vector3Tuple[]): Vector3Tuple {
  let x = 0
  let y = 0
  let z = 0
  for (const point of points) {
    x += point[0]
    y += point[1]
    z += point[2]
  }
  const count = points.length
  return [x / count, y / count, z / count]
}

function subtract3(a: Vector3Tuple, b: Vector3Tuple): Vector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

function cross3(a: Vector3Tuple, b: Vector3Tuple): Vector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}

function length3(value: Vector3Tuple): number {
  return Math.hypot(value[0], value[1], value[2])
}

function normalize3(value: Vector3Tuple): Vector3Tuple | null {
  const magnitude = length3(value)
  if (magnitude <= NORMAL_EPSILON) return null
  return [value[0] / magnitude, value[1] / magnitude, value[2] / magnitude]
}

function edgeKey(first: number, second: number): string {
  return first < second ? `${first}:${second}` : `${second}:${first}`
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    throw new Error('STL coordinates must be finite numbers')
  }
  const normalized = Math.abs(value) < 1e-9 ? 0 : value
  return normalized.toFixed(6)
}

function triangulateFace(face: PolyhedronFace): readonly [number, number, number][] {
  if (face.length < 3) {
    throw new Error('Face must have at least three vertices')
  }
  const triangles: [number, number, number][] = []
  for (let index = 1; index < face.length - 1; index += 1) {
    triangles.push([face[0], face[index], face[index + 1]])
  }
  return triangles
}

function validateManifold(solid: PolyhedronDefinition): void {
  const owners = new Map<string, number>()
  for (const face of solid.faces) {
    for (let index = 0; index < face.length; index += 1) {
      const start = face[index]
      const end = face[(index + 1) % face.length]
      const key = edgeKey(start, end)
      owners.set(key, (owners.get(key) ?? 0) + 1)
    }
  }
  for (const [key, count] of owners) {
    if (count !== 2) {
      throw new Error(`Edge ${key} is incident to ${count} faces; a closed manifold requires exactly two`)
    }
  }
}

/**
 * Export a closed, consistently oriented convex polyhedron as ASCII STL.
 *
 * Faces are triangulated by a fan from the first vertex (valid for the
 * convex Platonic solids). Each triangle is checked for finite coordinates,
 * positive area, and a stable outward normal. The result is a standard
 * ASCII STL with one facet per triangle.
 */
export function exportStl(
  solid: PolyhedronDefinition,
  options: StlExportOptions = {},
): StlExportResult {
  try {
    const scale = options.scaleMmPerUnit ?? 1
    if (!Number.isFinite(scale) || scale <= 0) {
      throw new Error('Scale must be a finite positive number')
    }

    if (solid.vertices.length < 4 || solid.faces.length < 4) {
      throw new Error('A closed polyhedron needs at least four vertices and four faces')
    }

    for (const [index, vertex] of solid.vertices.entries()) {
      if (
        vertex.length !== 3 ||
        !Number.isFinite(vertex[0]) ||
        !Number.isFinite(vertex[1]) ||
        !Number.isFinite(vertex[2])
      ) {
        throw new Error(`Vertex ${index} has a non-finite coordinate`)
      }
    }

    validateManifold(solid)
    const solidCentroid = centroid3(solid.vertices)

    const facets: string[] = []
    let triangleCount = 0

    for (const [faceIndex, face] of solid.faces.entries()) {
      const triangles = triangulateFace(face)
      for (const [aIndex, bIndex, cIndex] of triangles) {
        const a = solid.vertices[aIndex]
        const b = solid.vertices[bIndex]
        const c = solid.vertices[cIndex]
        if (!a || !b || !c) {
          throw new Error(`Face ${faceIndex} references a missing vertex`)
        }

        const scaledA: Vector3Tuple = [a[0] * scale, a[1] * scale, a[2] * scale]
        const scaledB: Vector3Tuple = [b[0] * scale, b[1] * scale, b[2] * scale]
        const scaledC: Vector3Tuple = [c[0] * scale, c[1] * scale, c[2] * scale]

        const edge1 = subtract3(scaledB, scaledA)
        const edge2 = subtract3(scaledC, scaledA)
        const normal = normalize3(cross3(edge1, edge2))
        if (!normal) {
          throw new Error(`Face ${faceIndex} produced a degenerate triangle`)
        }

        const area = length3(cross3(edge1, edge2)) * 0.5
        if (area <= AREA_EPSILON) {
          throw new Error(`Face ${faceIndex} produced a zero-area triangle`)
        }

        const triangleCentroid: Vector3Tuple = [
          (scaledA[0] + scaledB[0] + scaledC[0]) / 3,
          (scaledA[1] + scaledB[1] + scaledC[1]) / 3,
          (scaledA[2] + scaledB[2] + scaledC[2]) / 3,
        ]
        const outward = subtract3(triangleCentroid, [
          solidCentroid[0] * scale,
          solidCentroid[1] * scale,
          solidCentroid[2] * scale,
        ])
        if (length3(outward) > NORMAL_EPSILON && dot3(normal, outward) <= 0) {
          throw new Error(`Face ${faceIndex} is not wound so its normal points outward`)
        }

        facets.push(
          '  facet normal ' +
            formatNumber(normal[0]) +
            ' ' +
            formatNumber(normal[1]) +
            ' ' +
            formatNumber(normal[2]) +
            '\n    outer loop\n' +
            '      vertex ' +
            formatNumber(scaledA[0]) +
            ' ' +
            formatNumber(scaledA[1]) +
            ' ' +
            formatNumber(scaledA[2]) +
            '\n' +
            '      vertex ' +
            formatNumber(scaledB[0]) +
            ' ' +
            formatNumber(scaledB[1]) +
            ' ' +
            formatNumber(scaledB[2]) +
            '\n' +
            '      vertex ' +
            formatNumber(scaledC[0]) +
            ' ' +
            formatNumber(scaledC[1]) +
            ' ' +
            formatNumber(scaledC[2]) +
            '\n    endloop\n  endfacet',
        )
        triangleCount += 1
      }
    }

    if (triangleCount === 0) {
      throw new Error('No triangles were generated')
    }

    const name = (options.name ?? solid.name).replace(/[^A-Za-z0-9_ -]/g, '_')
    const stl =
      `solid ${name}\n` +
      facets.join('\n') +
      `\nendsolid ${name}\n`

    return { status: 'success', stl, triangleCount }
  } catch (error) {
    return {
      status: 'unsupported',
      reason: error instanceof Error ? error.message : 'STL export failed',
    }
  }
}
